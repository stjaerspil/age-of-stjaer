/**
 * Baneeditoren uden skærm: banen, der tegnes, og alt det, barnet kan gøre ved den (fase 9).
 *
 * - Male terræn med fingeren (en pensel på 3 x 3 tern, også mellem to punkter, så en hurtig finger ikke springer over).
 * - Sætte egen borg og fjendens borg eller port. En bygning, der sættes, gør jorden under sig til græs.
 * - Vælge banetype, landskab og størrelse, og titlens billeder (ingen fri tekst).
 * - Fortryde, og se med billeder, hvad der mangler, før banen kan spilles (validerBane).
 *
 * En ny bane er aldrig tom: den har en borg, en fjende, skov og guld, så den kan spilles med det samme.
 * Ingen Phaser og intet DOM her. Skærmen ligger i client/src/editor.
 */
import { MAKS_TITEL, skrivTiled, type Bane, type BaneTing, type Fejl } from './bane';
import { erBygningsData, fjendtlige, SPILLER, type Katalog } from './indhold';
import { Kort, tilfaeldig, type Terraen } from './kort';
import { TERRAEN_REGLER } from './terraen';
import { findSti, type Tern } from './sti';
import { validerBane } from './validering';

/** De banetyper, editoren laver, og fjendens bygning i hver af dem. */
export const FJENDE_BYGNING: Record<string, string> = { 'vaelt-borgen': 'fjendeborg', 'hold-stand': 'fjendeport' };
export const EDITOR_BANETYPER = Object.keys(FJENDE_BYGNING);
export const EGEN_BORG = 'borg';

/** Tre størrelser, som i designet. Mellem passer til en iPad, stor er som spillets største baner. */
export const STOERRELSER = { lille: 48, mellem: 72, stor: 96 } as const;
export type Stoerrelse = keyof typeof STOERRELSER;

/** Flest fjender (borge eller porte) på en bane fra editoren. */
export const MAKS_FJENDER = 4;
/** Penslens radius i tern: 1 giver 3 x 3 tern, så et barns finger kan ramme. */
export const PENSEL = 1;
/** Så mange skridt kan fortrydes. */
export const MAKS_FORTRYD = 40;

/** Tallene, en ny bane får (start-træ og -guld, arbejdere, bølger i hold stand). */
export const STANDARD_TAL: Record<string, number> = { trae: 250, guld: 200, arbejdere: 4, boelger: 5 };

export interface NyBaneValg {
  stoerrelse: number;
  landskab: string;
  banetype: string;
  froe: number;
  titel?: string[];
}

function cirkel(kort: Kort, kol: number, raek: number, radius: number, t: Terraen, kun?: Terraen): void {
  for (let r = Math.floor(raek - radius); r <= raek + radius; r++) {
    for (let k = Math.floor(kol - radius); k <= kol + radius; k++) {
      if (!kort.indenfor(k, r) || Math.hypot(k - kol, r - raek) > radius) continue;
      if (kun && kort.hent(k, r) !== kun) continue;
      kort.saet(k, r, t);
    }
  }
}

/**
 * En ny bane, der kan spilles med det samme: græs med skov langs kanten, skovklumper, en sø (lava på vulkanen),
 * borgen til venstre og fjenden til højre, hver med skov og et guldbjerg tæt ved.
 */
export function nyBane(o: NyBaneValg, katalog: Katalog): Bane {
  const n = o.stoerrelse;
  const kort = new Kort(n);
  const rnd = tilfaeldig(o.froe);
  const land = katalog.landskaber.get(o.landskab);
  const tilladt = new Set<Terraen>(land?.terraen ?? ['graes', 'skov', 'guld', 'bjerg']);
  const midt = Math.floor(n / 2) - 1;
  const borg = { kol: Math.round(n * 0.18), raek: midt };
  const fjende = { kol: n - Math.round(n * 0.18) - 2, raek: midt };

  // Skov langs kanten og klumper af skov rundt omkring (ikke tæt på borgene).
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (Math.min(k, r, n - 1 - k, n - 1 - r) < 2) kort.saet(k, r, 'skov');
  const klumper = Math.round((n * n) / 500);
  for (let i = 0; i < klumper; i++) {
    const k = 4 + rnd() * (n - 8);
    const r = 4 + rnd() * (n - 8);
    if (Math.hypot(k - borg.kol, r - borg.raek) < 9 || Math.hypot(k - fjende.kol, r - fjende.raek) < 9) continue;
    cirkel(kort, k, r, 1.5 + rnd() * 2, 'skov');
  }
  // En sø midt på kortet, oppe eller nede.
  const soe: Terraen | null = tilladt.has('vand') ? 'vand' : tilladt.has('lava') ? 'lava' : null;
  if (soe) cirkel(kort, n / 2, rnd() < 0.5 ? n * 0.22 : n * 0.78, Math.max(2, n / 18), soe);
  // Skov og guld ved begge borge, så der er noget at hente.
  for (const [b, side] of [
    [borg, 1],
    [fjende, -1],
  ] as const) {
    cirkel(kort, b.kol + 1, b.raek + 1, 5, 'graes');
    cirkel(kort, b.kol + 1 - 4 * side, b.raek - 5, 2.2, 'skov');
    const gk = b.kol + 1 + 4 * side;
    const gr = b.raek + 7;
    cirkel(kort, gk, gr, 2.5, 'graes');
    for (let r = gr - 1; r <= gr + 1; r++) for (let k = gk - 1; k <= gk + 1; k++) kort.saet(k, r, 'guld');
    if (tilladt.has('bjerg')) kort.saet(gk, gr, 'bjerg');
  }
  // Terræn, landskabet ikke har, bliver til græs (fx vand på vulkanen).
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (!tilladt.has(kort.hent(k, r))) kort.saet(k, r, 'graes');

  const ting: BaneTing[] = [{ navn: EGEN_BORG, hold: SPILLER, ...borg }];
  const fjendeNavn = FJENDE_BYGNING[o.banetype];
  if (fjendeNavn) ting.push({ navn: fjendeNavn, hold: 1, ...fjende });
  return { kort, banetype: o.banetype, landskab: o.landskab, ting, tal: { ...STANDARD_TAL }, titel: o.titel?.slice(0, MAKS_TITEL) ?? [] };
}

/** Det, der vises i editorens linje nederst: er banen klar, og hvad mangler (borg, fjende, træ, guld). */
export type Del = 'borg' | 'fjende' | 'trae' | 'guld';
export const DELE: readonly Del[] = ['borg', 'fjende', 'trae', 'guld'];

export interface Status {
  ok: boolean;
  /** Hver del er i orden (true) eller har en fejl (false). */
  dele: Record<Del, boolean>;
  /** Stedet på kortet, hvor den første fejl er, hvis der er et. */
  sted?: { kol: number; raek: number };
}

/** Oversæt valideringens fejlkoder til billeder: hvilken del af banen fejlen hører til. */
export function status(fejl: Fejl[], katalog: Katalog): Status {
  const dele: Record<Del, boolean> = { borg: true, fjende: true, trae: true, guld: true };
  for (const f of fejl) {
    switch (f.kode) {
      case 'ingen-borg':
      case 'flere-borge':
      case 'ingen-plads-ved-borgen':
        dele.borg = false;
        break;
      case 'ingen-fjende':
      case 'fjende-kan-ikke-naa':
        dele.fjende = false;
        break;
      case 'intet-trae':
        dele.trae = false;
        break;
      case 'intet-guld':
        dele.guld = false;
        break;
      default: {
        // En bygning på et forkert sted: borgen eller fjenden.
        const d = f.ting ? katalog.ting(f.ting) : undefined;
        if (d && erBygningsData(d) && d.kunHold === 'spiller') dele.borg = false;
        else if (d) dele.fjende = false;
      }
    }
  }
  const sted = fejl.find((f) => f.kol !== undefined && f.raek !== undefined);
  return { ok: fejl.length === 0, dele, ...(sted ? { sted: { kol: sted.kol!, raek: sted.raek! } } : {}) };
}

/** Et øjebliksbillede til fortryd. */
interface Billede {
  kort: Kort;
  banetype: string;
  landskab: string;
  ting: BaneTing[];
  titel: string[];
}

/** Det, der er ændret: enkelte tern (tegn dem igen) eller det hele (tegn kortet forfra). */
export type Aendring = { alt: true } | { alt: false; tern: Tern[] };

function kopiKort(k: Kort): Kort {
  const ny = new Kort(k.stoerrelse);
  for (let r = 0; r < k.stoerrelse; r++) for (let c = 0; c < k.stoerrelse; c++) ny.saet(c, r, k.hent(c, r));
  return ny;
}

/** Terræn, der ikke findes i et landskab, bliver til noget, der ligner: vand og lava bytter plads. */
const ERSTAT: Partial<Record<Terraen, Terraen[]>> = { vand: ['lava', 'graes'], lava: ['vand', 'graes'], vadested: ['graes'] };

export class BaneEditor {
  bane: Bane;
  private readonly fortrydStak: Billede[] = [];

  constructor(
    bane: Bane,
    readonly katalog: Katalog,
  ) {
    this.bane = { ...bane, kort: kopiKort(bane.kort), ting: bane.ting.map((t) => ({ ...t })), tal: { ...bane.tal }, titel: [...(bane.titel ?? [])] };
  }

  get n(): number {
    return this.bane.kort.stoerrelse;
  }

  /** Fjendens bygning i den valgte banetype (fjendeborg eller fjendeport). */
  get fjende(): string {
    return FJENDE_BYGNING[this.bane.banetype] ?? 'fjendeborg';
  }

  /** Det terræn, der kan males i landskabet. */
  get terraen(): Terraen[] {
    return [...(this.katalog.landskaber.get(this.bane.landskab)?.terraen ?? ['graes'])];
  }

  get kanFortryde(): boolean {
    return this.fortrydStak.length > 0;
  }

  /** Husk banen, som den er nu, så næste skridt kan fortrydes. Kaldes før hvert skridt (en hel streg er ét skridt). */
  husk(): void {
    const b = this.bane;
    this.fortrydStak.push({ kort: kopiKort(b.kort), banetype: b.banetype, landskab: b.landskab, ting: b.ting.map((t) => ({ ...t })), titel: [...(b.titel ?? [])] });
    if (this.fortrydStak.length > MAKS_FORTRYD) this.fortrydStak.shift();
  }

  /** Glem det sidst huskede (et skridt, der ikke ændrede noget, fx et tryk på et tern med samme terræn). */
  glem(): void {
    this.fortrydStak.pop();
  }

  /** Fortryd det sidste skridt. Giver det, der skal tegnes igen, eller null, hvis der intet er at fortryde. */
  fortryd(): Aendring | null {
    const f = this.fortrydStak.pop();
    if (!f) return null;
    const foer = this.bane;
    const alt = f.kort.stoerrelse !== foer.kort.stoerrelse || f.landskab !== foer.landskab;
    const tern: Tern[] = [];
    // Samme størrelse og landskab: kortet beholdes (visningen tegner netop det kort) og får de gamle tern igen.
    let kort = foer.kort;
    if (alt) kort = f.kort;
    else {
      for (let r = 0; r < this.n; r++) {
        for (let k = 0; k < this.n; k++) {
          if (f.kort.hent(k, r) === kort.hent(k, r)) continue;
          kort.saet(k, r, f.kort.hent(k, r));
          tern.push([k, r]);
        }
      }
    }
    this.bane = { ...foer, kort, banetype: f.banetype, landskab: f.landskab, ting: f.ting, titel: f.titel };
    return alt ? { alt: true } : { alt: false, tern };
  }

  /** Indekset på bygningen, der står på ternet, eller -1. */
  tingPaa(kol: number, raek: number): number {
    return this.bane.ting.findIndex((t) => {
      const s = this.katalog.bygninger.get(t.navn)?.stoerrelse ?? 1;
      return kol >= t.kol && kol < t.kol + s && raek >= t.raek && raek < t.raek + s;
    });
  }

  private optaget(kol: number, raek: number): boolean {
    return this.tingPaa(kol, raek) >= 0;
  }

  /** Mal med penslen omkring et tern. Tern under bygninger males ikke. Giver de tern, der er ændret. */
  mal(kol: number, raek: number, t: Terraen): Tern[] {
    if (!this.terraen.includes(t)) return [];
    const ud: Tern[] = [];
    const kort = this.bane.kort;
    for (let r = raek - PENSEL; r <= raek + PENSEL; r++) {
      for (let k = kol - PENSEL; k <= kol + PENSEL; k++) {
        if (!kort.indenfor(k, r) || kort.hent(k, r) === t || this.optaget(k, r)) continue;
        kort.saet(k, r, t);
        ud.push([k, r]);
      }
    }
    return ud;
  }

  /** Mal langs en linje fra et tern til et andet (fingeren kan flytte sig flere tern mellem to hændelser). */
  malLinje(fra: Tern, til: Tern, t: Terraen): Tern[] {
    const ud: Tern[] = [];
    const skridt = Math.max(Math.abs(til[0] - fra[0]), Math.abs(til[1] - fra[1]), 1);
    for (let i = 0; i <= skridt; i++) {
      const k = Math.round(fra[0] + ((til[0] - fra[0]) * i) / skridt);
      const r = Math.round(fra[1] + ((til[1] - fra[1]) * i) / skridt);
      ud.push(...this.mal(k, r, t));
    }
    return ud;
  }

  /** Kan bygningen stå her (inden for kortet og ikke oven i en anden end `undtagen`)? Jorden gøres til græs. */
  kanStaa(navn: string, kol: number, raek: number, undtagen = -1): boolean {
    const s = this.katalog.bygninger.get(navn)?.stoerrelse ?? 1;
    if (kol < 0 || raek < 0 || kol + s > this.n || raek + s > this.n) return false;
    for (let r = raek; r < raek + s; r++) {
      for (let k = kol; k < kol + s; k++) {
        const i = this.tingPaa(k, r);
        if (i >= 0 && i !== undtagen) return false;
      }
    }
    return true;
  }

  /** Flest fjender er nået? */
  get fuldt(): boolean {
    return this.bane.ting.filter((t) => fjendtlige(SPILLER, t.hold)).length >= MAKS_FJENDER;
  }

  /**
   * Sæt en bygning. Borgen findes kun én gang, så den flyttes. `flyt` er en bygning, der flyttes (dens indeks).
   * Jorden under bygningen bliver græs, hvis man ikke kan bygge på den. Giver de tern, der er ændret, eller null,
   * hvis bygningen ikke kan stå der.
   */
  placer(navn: string, kol: number, raek: number, flyt = -1): Tern[] | null {
    const d = this.katalog.bygninger.get(navn);
    if (!d) return null;
    const ting = this.bane.ting;
    const borg = navn === EGEN_BORG ? ting.findIndex((t) => t.navn === EGEN_BORG) : -1;
    const fra = flyt >= 0 ? flyt : borg;
    if (!this.kanStaa(navn, kol, raek, fra)) return null;
    if (fra < 0 && this.fuldt && navn !== EGEN_BORG) return null;
    this.husk();
    const hold = d.kunHold === 'spiller' ? SPILLER : 1;
    if (fra >= 0) ting[fra] = { navn, hold, kol, raek };
    else ting.push({ navn, hold, kol, raek });
    const ud: Tern[] = [];
    for (let r = raek; r < raek + d.stoerrelse; r++) {
      for (let k = kol; k < kol + d.stoerrelse; k++) {
        if (TERRAEN_REGLER[this.bane.kort.hent(k, r)].byg) continue;
        this.bane.kort.saet(k, r, 'graes');
        ud.push([k, r]);
      }
    }
    return ud;
  }

  /** Fjern en bygning (ikke borgen: der skal altid være en). */
  fjern(i: number): boolean {
    const t = this.bane.ting[i];
    if (!t || t.navn === EGEN_BORG) return false;
    this.husk();
    this.bane.ting.splice(i, 1);
    return true;
  }

  /** Skift banetype. Fjendens bygninger skiftes med (borg til port og omvendt). */
  saetBanetype(type: string): boolean {
    if (!(type in FJENDE_BYGNING) || type === this.bane.banetype) return false;
    this.husk();
    const ny = FJENDE_BYGNING[type];
    this.bane.banetype = type;
    this.bane.ting = this.bane.ting.map((t) => (fjendtlige(SPILLER, t.hold) && Object.values(FJENDE_BYGNING).includes(t.navn) ? { ...t, navn: ny } : t));
    if (type === 'hold-stand' && this.bane.tal.boelger === undefined) this.bane.tal.boelger = STANDARD_TAL.boelger;
    return true;
  }

  /** Skift landskab. Terræn, landskabet ikke har, bliver til noget, der ligner (vand bliver lava på vulkanen). */
  saetLandskab(navn: string): boolean {
    const land = this.katalog.landskaber.get(navn);
    if (!land || navn === this.bane.landskab) return false;
    this.husk();
    const tilladt = new Set<Terraen>(land.terraen);
    const kort = this.bane.kort;
    for (let r = 0; r < this.n; r++) {
      for (let k = 0; k < this.n; k++) {
        const t = kort.hent(k, r);
        if (tilladt.has(t)) continue;
        kort.saet(k, r, (ERSTAT[t] ?? []).find((x) => tilladt.has(x)) ?? 'graes');
      }
    }
    this.bane.landskab = navn;
    return true;
  }

  /** En ny størrelse giver en ny bane (med samme landskab, banetype og titel). Kan fortrydes. */
  saetStoerrelse(n: number, froe: number): boolean {
    if (n === this.n) return false;
    this.husk();
    const b = this.bane;
    this.bane = nyBane({ stoerrelse: n, landskab: b.landskab, banetype: b.banetype, froe, titel: b.titel }, this.katalog);
    return true;
  }

  /** Start forfra med en ny bane i samme størrelse. Kan fortrydes. */
  forfra(froe: number): void {
    this.husk();
    const b = this.bane;
    this.bane = nyBane({ stoerrelse: this.n, landskab: b.landskab, banetype: b.banetype, froe, titel: b.titel }, this.katalog);
  }

  /** Sæt et af titlens billeder (plads 0, 1 eller 2). */
  saetTitel(plads: number, navn: string): void {
    if (plads < 0 || plads >= MAKS_TITEL) return;
    this.husk();
    const titel = [...(this.bane.titel ?? [])];
    while (titel.length <= plads) titel.push(navn);
    titel[plads] = navn;
    this.bane.titel = titel;
  }

  /**
   * Fjendens vej hen til borgen (fra den første fjende), som editoren viser med prikker. Null, hvis der ingen er.
   * Fjendens egne bygninger og terræn, man ikke kan gå på, spærrer. Borgen og de andre egne bygninger kan væltes.
   */
  vej(): Tern[] | null {
    const { kort, ting } = this.bane;
    const n = this.n;
    const borg = ting.find((t) => t.navn === EGEN_BORG);
    const fjende = ting.find((t) => fjendtlige(SPILLER, t.hold));
    if (!borg || !fjende) return null;
    const s = (navn: string) => this.katalog.bygninger.get(navn)?.stoerrelse ?? 1;
    const spaerret = new Uint8Array(n * n);
    for (const t of ting) {
      if (!fjendtlige(SPILLER, t.hold)) continue;
      for (let r = t.raek; r < t.raek + s(t.navn); r++) for (let k = t.kol; k < t.kol + s(t.navn); k++) if (kort.indenfor(k, r)) spaerret[r * n + k] = 1;
    }
    const gaa = (k: number, r: number) => kort.indenfor(k, r) && TERRAEN_REGLER[kort.hent(k, r)].gaa && !spaerret[r * n + k];
    const sf = s(fjende.navn);
    let start: Tern | null = null;
    for (let r = fjende.raek - 1; r <= fjende.raek + sf && !start; r++) {
      for (let k = fjende.kol - 1; k <= fjende.kol + sf && !start; k++) if (gaa(k, r)) start = [k, r];
    }
    if (!start) return null;
    const sb = s(borg.navn);
    const ved = (k: number, r: number) => k >= borg.kol - 1 && k <= borg.kol + sb && r >= borg.raek - 1 && r <= borg.raek + sb;
    const mk = borg.kol + sb / 2;
    const mr = borg.raek + sb / 2;
    const sti = findSti({
      n,
      start,
      pris: (k, r) => (gaa(k, r) ? 1 : Infinity),
      maal: ved,
      skoen: (k, r) => Math.max(0, Math.max(Math.abs(k - mk), Math.abs(r - mr)) - sb / 2 - 1),
    });
    return sti ? [start, ...sti] : null;
  }

  fejl(): Fejl[] {
    return validerBane(this.bane, this.katalog);
  }

  status(): Status {
    return status(this.fejl(), this.katalog);
  }

  /** Banen som Tiled-JSON (tekst), som den gemmes og spilles. */
  tilTiled(): string {
    return JSON.stringify(skrivTiled(this.bane));
  }
}
