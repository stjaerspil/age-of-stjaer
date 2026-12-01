/**
 * Validering af baner. Spillet tjekker enhver bane, når den indlæses (også børnenes baner fra portalen),
 * og nægter at starte en bane, der ikke kan spilles. Der er ingen validering på serveren.
 * Ingen Phaser og intet DOM her.
 */
import { laesTiled, type Bane, type Fejl } from './bane';
import { erBygningsData, fjendtlige, SPILLER, type Katalog } from './indhold';
import type { Terraen } from './kort';
import { afstande, omraader, udgangsTern, type Tern } from './sti';
import { TERRAEN_REGLER, vedVand, type Ressource } from './terraen';
import { Verden, type Valg } from './verden';

/** Så mange skridt fra borgen skal der højst være til træ og til guld. */
export const RESSOURCE_RAEKKEVIDDE = 20;

/** Alle de fejl, banen har. En tom liste betyder, at banen kan spilles. */
export function validerBane(bane: Bane, katalog: Katalog): Fejl[] {
  const fejl: Fejl[] = [];
  const { kort } = bane;
  const n = kort.stoerrelse;
  const banetype = katalog.banetyper.get(bane.banetype);
  const landskab = katalog.landskaber.get(bane.landskab);
  if (!banetype) fejl.push({ kode: 'ukendt-banetype', ting: bane.banetype });
  if (!landskab) fejl.push({ kode: 'ukendt-landskab', ting: bane.landskab });
  if (landskab) {
    const tilladt = new Set<Terraen>(landskab.terraen);
    outer: for (let r = 0; r < n; r++) {
      for (let k = 0; k < n; k++) {
        if (!tilladt.has(kort.hent(k, r))) {
          fejl.push({ kode: 'terraen-passer-ikke', kol: k, raek: r, ting: kort.hent(k, r) });
          break outer;
        }
      }
    }
  }

  // Tingene: kendte bygninger, inden for kortet, på lovlige tern og ikke oven i hinanden.
  const optaget = new Int32Array(n * n);
  bane.ting.forEach((t, i) => {
    const d = katalog.ting(t.navn);
    if (!d || !erBygningsData(d)) return void fejl.push({ kode: 'ukendt-ting', kol: t.kol, raek: t.raek, ting: t.navn });
    const s = d.stoerrelse;
    if ((d.kunHold === 'spiller' && t.hold !== SPILLER) || (d.kunHold === 'fjende' && t.hold === SPILLER)) {
      return void fejl.push({ kode: 'forkert-hold', kol: t.kol, raek: t.raek, ting: t.navn });
    }
    if (t.kol < 0 || t.raek < 0 || t.kol + s > n || t.raek + s > n) return void fejl.push({ kode: 'uden-for-kortet', kol: t.kol, raek: t.raek, ting: t.navn });
    for (let r = t.raek; r < t.raek + s; r++) {
      for (let k = t.kol; k < t.kol + s; k++) {
        const terr = kort.hent(k, r);
        if (d.staarPaa ? !d.staarPaa.includes(terr) : !TERRAEN_REGLER[terr].byg) return void fejl.push({ kode: 'ulovligt-tern', kol: k, raek: r, ting: t.navn });
        if (optaget[r * n + k]) return void fejl.push({ kode: 'oven-i-hinanden', kol: k, raek: r, ting: t.navn });
        optaget[r * n + k] = i + 1;
      }
    }
    if (d.vedVand && !vedVand(kort, t.kol, t.raek, s)) return void fejl.push({ kode: 'ulovligt-tern', kol: t.kol, raek: t.raek, ting: t.navn });
  });
  if (fejl.length > 0) return fejl;

  // Netop én egen borg.
  const egne = bane.ting.filter((t) => t.hold === SPILLER && katalog.egenskaber(t.navn).hjerte);
  if (egne.length === 0) fejl.push({ kode: 'ingen-borg' });
  if (egne.length > 1) fejl.push({ kode: 'flere-borge', kol: egne[1].kol, raek: egne[1].raek, ting: egne[1].navn });
  if (banetype) fejl.push(...banetype.valider(bane, katalog));
  if (fejl.length > 0) return fejl;

  // Fjenderne skal kunne gå hen til borgen, og der skal være træ og guld tæt på.
  // Bygninger, som ingen kan vælte (liv 0), og fjendens egne bygninger spærrer vejen. Spillerens kan fjenden vælte.
  const borg = egne[0];
  const sBorg = katalog.bygninger.get(borg.navn)!.stoerrelse;
  const spaerret = new Uint8Array(n * n);
  for (const t of bane.ting) {
    const d = katalog.bygninger.get(t.navn)!;
    if (t.hold === SPILLER && d.liv > 0) continue;
    for (let r = t.raek; r < t.raek + d.stoerrelse; r++) for (let k = t.kol; k < t.kol + d.stoerrelse; k++) spaerret[r * n + k] = 1;
  }
  const gaa = (k: number, r: number) => TERRAEN_REGLER[kort.hent(k, r)].gaa && !spaerret[r * n + k];
  const d = afstande(n, rundtOm(borg.kol, borg.raek, sBorg).filter(([k, r]) => kort.indenfor(k, r) && gaa(k, r)), gaa);
  const naaet = (k: number, r: number, maks = Infinity) => kort.indenfor(k, r) && d[r * n + k] >= 0 && d[r * n + k] <= maks;

  // Figurer kommer ud i det største område, man kan gå i, ved siden af bygningen (som i spillet).
  // Derfra skal de kunne nå borgen.
  const omr = omraader(n, (k, r) => TERRAEN_REGLER[kort.hent(k, r)].gaa);
  const vedBorgen = new Set<number>();
  for (const [k, r] of rundtOm(borg.kol, borg.raek, sBorg)) if (kort.indenfor(k, r) && omr.nr[r * n + k] >= 0) vedBorgen.add(omr.nr[r * n + k]);
  const udgang = (kol: number, raek: number, s: number) => udgangsTern(kol, raek, s, n, omr, (k, r) => !optaget[r * n + k], vedBorgen);

  for (const t of bane.ting) {
    if (!fjendtlige(SPILLER, t.hold) || katalog.egenskaber(t.navn).laver.length === 0) continue;
    const ud = udgang(t.kol, t.raek, katalog.bygninger.get(t.navn)!.stoerrelse);
    if (!ud || !naaet(ud[0], ud[1])) fejl.push({ kode: 'fjende-kan-ikke-naa', kol: t.kol, raek: t.raek, ting: t.navn });
  }
  // Spillerens arbejdere kommer også ud ved borgen og skal kunne komme rundt.
  const hjem = udgang(borg.kol, borg.raek, sBorg);
  if (!hjem || !naaet(hjem[0], hjem[1])) fejl.push({ kode: 'ingen-plads-ved-borgen', kol: borg.kol, raek: borg.raek, ting: borg.navn });

  const finder = (slags: Ressource): boolean => {
    for (let r = 0; r < n; r++) {
      for (let k = 0; k < n; k++) {
        if (TERRAEN_REGLER[kort.hent(k, r)].ressource !== slags) continue;
        if (rundtOm(k, r, 1).some(([nk, nr]) => naaet(nk, nr, RESSOURCE_RAEKKEVIDDE))) return true;
      }
    }
    return false;
  };
  if (!finder('trae')) fejl.push({ kode: 'intet-trae' });
  if (!finder('guld')) fejl.push({ kode: 'intet-guld' });
  return fejl;
}

/** Ternene lige uden om et felt på s x s tern (også de skrå hjørner). */
function rundtOm(kol: number, raek: number, s: number): Tern[] {
  const ud: Tern[] = [];
  for (let r = raek - 1; r <= raek + s; r++) {
    for (let k = kol - 1; k <= kol + s; k++) {
      if (r === raek - 1 || r === raek + s || k === kol - 1 || k === kol + s) ud.push([k, r]);
    }
  }
  return ud;
}

/** Læs, tjek og start en bane. Er den ødelagt, fås fejlene i stedet for en verden. */
export function aabnBane(input: unknown, katalog: Katalog, valg: Valg = {}): { verden: Verden; fejl?: undefined } | { verden?: undefined; fejl: Fejl[] } {
  const laest = laesTiled(input);
  if (laest.fejl) return { fejl: laest.fejl };
  const fejl = validerBane(laest.bane, katalog);
  if (fejl.length > 0) return { fejl };
  return { verden: new Verden(katalog, laest.bane, valg) };
}
