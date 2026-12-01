/**
 * Styringen: hvad et tryk på kortet eller en knap betyder for spillet. Uden Phaser og uden DOM, så den kan testes.
 *
 * - Tryk på egen figur vælger den. Tryk på egen bygning vælger bygningen (så kan den lave figurer).
 * - Med figurer valgt: tryk på jorden sender dem derhen, tryk på en fjende angriber, tryk på skov eller guld
 *   sender arbejderne efter træ og guld, og tryk på et fundament får arbejderne til at bygge.
 * - ALLE vælger alle soldater. Tre grupper husker et valg: tryk på en tom gruppe gemmer, tryk på en fuld vælger.
 *
 * Alle punkter er i designets pixel i verden (et tern er 64 x 32), som i render/iso.ts.
 */
import { fjendtlige, SPILLER } from '../core/indhold';
import { TERRAEN_REGLER } from '../core/terraen';
import type { ByggeSvar, Bygning, Figur, Ting, Verden } from '../core/verden';
import type { Tern } from '../core/sti';
import { screenToTile, screenToTileF, tileToScreen, TILE_H, TILE_W } from '../render/iso';

export const ANTAL_GRUPPER = 3;

/** Hvad der skete ved et tryk på kortet. Visningen viser et lille tegn og spiller en lyd. */
export type TrykSvar =
  | { t: 'valgt'; id: number }
  | { t: 'sendt'; kol: number; raek: number }
  | { t: 'angrib'; id: number }
  | { t: 'saml'; kol: number; raek: number }
  | { t: 'byg'; id: number }
  | { t: 'fravalgt' }
  | { t: 'intet' };

/** Hvor en figur kan rammes med en finger: et felt omkring kroppen, over fødderne (designets pixel). */
const FIGUR_BREDDE = 30;
const FIGUR_TOP = 64;
const FIGUR_BUND = 12;

/**
 * Figurens fødder i verden. Med id flyttes figuren en lille smule, fast for hver figur, så flere figurer
 * på samme tern (fx nye arbejdere ved borgen) ikke står præcis oven i hinanden.
 */
export const fodpunkt = (f: { x: number; y: number; id?: number }) => {
  const p = tileToScreen(f.x - 0.5, f.y - 0.5);
  if (f.id === undefined) return p;
  return { x: p.x + (((f.id * 37) % 7) - 3) * 4, y: p.y + (((f.id * 53) % 5) - 2) * 2 };
};

/** Hvor stor en bygning ser ud på skærmen: fra venstre til højre hjørne og fra toppen af taget til det nederste hjørne. */
export function bygningsBoks(b: { kol: number; raek: number; s: number }): { venstre: number; hoejre: number; top: number; bund: number } {
  const top = tileToScreen(b.kol - 0.5, b.raek - 0.5);
  return {
    venstre: top.x - (b.s * TILE_W) / 2,
    hoejre: top.x + (b.s * TILE_W) / 2,
    top: top.y - (b.s === 1 ? 50 : 70),
    bund: top.y + b.s * TILE_H,
  };
}

export class Styring {
  /** De valgte figurer (kun egne). */
  valgt: number[] = [];
  /** Den valgte bygning (kun egen). */
  valgtBygning: number | null = null;
  readonly grupper: number[][] = Array.from({ length: ANTAL_GRUPPER }, () => []);

  constructor(readonly v: Verden) {}

  /** Fjern figurer og bygninger, der ikke er her mere. Kaldes efter hvert trin. */
  ryd(): void {
    const lever = (id: number) => {
      const t = this.v.ting(id);
      return !!t && t.liv > 0;
    };
    if (this.valgt.some((id) => !lever(id))) this.valgt = this.valgt.filter(lever);
    for (let i = 0; i < this.grupper.length; i++) if (this.grupper[i].some((id) => !lever(id))) this.grupper[i] = this.grupper[i].filter(lever);
    if (this.valgtBygning !== null && !lever(this.valgtBygning)) this.valgtBygning = null;
  }

  /** De valgte figurer, som stadig er der. */
  valgte(): Figur[] {
    const ud: Figur[] = [];
    for (const id of this.valgt) {
      const f = this.v.ting(id);
      if (f?.slags === 'figur' && f.liv > 0) ud.push(f);
    }
    return ud;
  }

  bygning(): Bygning | null {
    const b = this.valgtBygning === null ? undefined : this.v.ting(this.valgtBygning);
    return b?.slags === 'bygning' ? b : null;
  }

  /** Den figur eller bygning, der er under fingeren. Figurer går forrest, de nærmeste først. */
  find(wx: number, wy: number): Ting | undefined {
    let bedst: Figur | undefined;
    let bd = Infinity;
    for (const f of this.v.figurer) {
      if (f.liv <= 0) continue;
      const p = fodpunkt(f);
      // store figurer (kæmpetrolden) kan rammes på hele kroppen, også hovedet
      const k = this.v.katalog.figurer.get(f.navn)?.stoerrelse ?? 1;
      if (Math.abs(wx - p.x) > FIGUR_BREDDE * k || wy < p.y - FIGUR_TOP * k || wy > p.y + FIGUR_BUND) continue;
      const d = Math.hypot(wx - p.x, wy - (p.y - (FIGUR_TOP * k) / 2)) / k;
      if (d < bd) {
        bd = d;
        bedst = f;
      }
    }
    if (bedst) return bedst;
    // Bygningen på ternet under fingeren, ellers en bygning, hvis tag eller mure er under fingeren (den forreste).
    const t = screenToTile(wx, wy);
    const paa = this.v.bygningPaa(t.col, t.row);
    if (paa) return paa;
    let forrest: Bygning | undefined;
    for (const b of this.v.bygninger) {
      const k = bygningsBoks(b);
      if (wx < k.venstre || wx > k.hoejre || wy < k.top || wy > k.bund) continue;
      // Kun den del, der står over bygningens egne tern: fra taget og ned til grundens midte.
      const midt = tileToScreen(b.kol + (b.s - 1) / 2, b.raek + (b.s - 1) / 2);
      if (wy > midt.y) continue;
      if (!forrest || b.kol + b.raek > forrest.kol + forrest.raek) forrest = b;
    }
    return forrest;
  }

  /** Et tryk på kortet. */
  tryk(wx: number, wy: number): TrykSvar {
    const v = this.v;
    const ting = this.find(wx, wy);
    const valgte = this.valgte();
    const soldater = valgte.filter((f) => v.egenskaber(f).angreb);
    const arbejdere = valgte.filter((f) => v.egenskaber(f).bygger || v.egenskaber(f).samler);

    if (ting && fjendtlige(SPILLER, ting.hold)) {
      // En fjende: angrib den, hvis det kan lade sig gøre (en fjendeport kan ikke væltes, og jordhajen
      // spilder ikke sit ene slag på en bygning).
      const kan = soldater.filter((f) => !(v.egenskaber(f).engangs && ting.slags === 'bygning'));
      if (kan.length > 0 && ting.maksLiv > 0) {
        v.angrib(
          kan.map((f) => f.id),
          ting.id,
        );
        return { t: 'angrib', id: ting.id };
      }
      return { t: 'intet' };
    }
    if (ting?.slags === 'figur') {
      this.valgt = [ting.id];
      this.valgtBygning = null;
      return { t: 'valgt', id: ting.id };
    }
    if (ting?.slags === 'bygning') {
      if (!ting.faerdig && arbejdere.length > 0) {
        v.hjaelpByg(
          arbejdere.map((f) => f.id),
          ting.id,
        );
        return { t: 'byg', id: ting.id };
      }
      this.valgt = [];
      this.valgtBygning = ting.id;
      return { t: 'valgt', id: ting.id };
    }

    // Jorden.
    const t = screenToTile(wx, wy);
    if (!v.kort.indenfor(t.col, t.row)) return { t: 'intet' };
    if (valgte.length === 0) {
      if (this.valgtBygning === null) return { t: 'intet' };
      this.valgtBygning = null;
      return { t: 'fravalgt' };
    }
    const ressource = TERRAEN_REGLER[v.kort.hent(t.col, t.row)].ressource;
    const samlere = ressource ? valgte.filter((f) => v.egenskaber(f).samler) : [];
    if (samlere.length > 0) {
      v.saml(
        samlere.map((f) => f.id),
        t.col,
        t.row,
      );
      const resten = valgte.filter((f) => !samlere.includes(f));
      if (resten.length > 0) v.flyt(resten.map((f) => f.id), t.col, t.row);
      return { t: 'saml', kol: t.col, raek: t.row };
    }
    v.flyt(
      valgte.map((f) => f.id),
      t.col,
      t.row,
    );
    return { t: 'sendt', kol: t.col, raek: t.row };
  }

  /** ALLE: vælg alle egne soldater. Er der ingen soldater, vælges alle egne figurer. */
  alle(): number {
    const mine = this.v.figurer.filter((f) => f.hold === SPILLER && f.liv > 0);
    const soldater = mine.filter((f) => this.v.egenskaber(f).angreb);
    this.valgt = (soldater.length > 0 ? soldater : mine).map((f) => f.id);
    this.valgtBygning = null;
    return this.valgt.length;
  }

  /**
   * Tryk på en gruppe. Er gruppen tom, gemmes det, der er valgt (er intet valgt, sker der intet).
   * Er den fuld, vælges gruppen.
   */
  gruppe(i: number): 'gemt' | 'valgt' | 'intet' {
    const g = this.grupper[i];
    if (!g) return 'intet';
    if (g.length === 0) {
      const valgte = this.valgte();
      if (valgte.length === 0) return 'intet';
      this.grupper[i] = valgte.map((f) => f.id);
      return 'gemt';
    }
    this.valgt = [...g];
    this.valgtBygning = null;
    return 'valgt';
  }

  /** Hold fingeren på en gruppe: gem det, der er valgt, i den (også over en fuld gruppe). */
  gemGruppe(i: number): boolean {
    const valgte = this.valgte();
    if (!this.grupper[i] || valgte.length === 0) return false;
    this.grupper[i] = valgte.map((f) => f.id);
    return true;
  }

  /** Den figur, der er flest af blandt id'erne. Bruges som billede på knappen. */
  flestAf(ids: readonly number[]): string | null {
    const antal = new Map<string, number>();
    for (const id of ids) {
      const f = this.v.ting(id);
      if (f?.slags === 'figur') antal.set(f.navn, (antal.get(f.navn) ?? 0) + 1);
    }
    let bedst: string | null = null;
    let n = 0;
    for (const [navn, a] of antal) {
      if (a > n) {
        bedst = navn;
        n = a;
      }
    }
    return bedst;
  }

  // ---------- Byggeri ----------

  /** Grunden for en bygning med fingeren i (wx, wy): en 2x2-bygning lægges, så fingeren er midt på den. */
  grund(navn: string, wx: number, wy: number): Tern {
    const s = this.v.katalog.bygninger.get(navn)?.stoerrelse ?? 1;
    const t = screenToTileF(wx, wy);
    return [Math.round(t.col - (s - 1) / 2), Math.round(t.row - (s - 1) / 2)];
  }

  /** Grøn eller rød skygge: kan bygningen stå her, og er der råd? */
  kanBygge(navn: string, kol: number, raek: number): boolean {
    const d = this.v.katalog.bygninger.get(navn);
    return !!d && d.kanBygges && this.v.kanPlacere(navn, kol, raek) && this.v.kanBetale(SPILLER, d.pris);
  }

  /** De valgte arbejdere, eller undefined (så sendes den nærmeste ledige). */
  private bygherrer(): number[] | undefined {
    const a = this.valgte().filter((f) => this.v.egenskaber(f).bygger);
    return a.length > 0 ? a.map((f) => f.id) : undefined;
  }

  byg(navn: string, kol: number, raek: number): ByggeSvar {
    return this.v.byg(SPILLER, navn, kol, raek, this.bygherrer());
  }

  /** Ternene på en lige linje fra a til b (hvert tern rører det forrige, også på skrå). */
  static linje(a: Tern, b: Tern): Tern[] {
    const ud: Tern[] = [];
    const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
    for (let i = 0; i <= n; i++) {
      const t = n === 0 ? 0 : i / n;
      const p: Tern = [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t)];
      const sidst = ud[ud.length - 1];
      if (!sidst || sidst[0] !== p[0] || sidst[1] !== p[1]) ud.push(p);
    }
    return ud;
  }

  /** Skyggen for en trukket mur: hvert tern er grønt, hvis der er plads og råd til det og alle før det. */
  linjeSkygge(navn: string, tern: Tern[]): { kol: number; raek: number; ok: boolean }[] {
    const d = this.v.katalog.bygninger.get(navn);
    const r = { ...this.v.ressourcer(SPILLER) };
    return tern.map(([kol, raek]) => {
      let ok = !!d && d.kanBygges && this.v.kanPlacere(navn, kol, raek) && r.trae >= d.pris.trae && r.guld >= d.pris.guld;
      if (ok && d) {
        r.trae -= d.pris.trae;
        r.guld -= d.pris.guld;
      } else ok = false;
      return { kol, raek, ok };
    });
  }

  /**
   * Byg en trukket mur. Samme arbejder bygger det hele og begynder i den ende, der er nærmest,
   * så den ikke først skal gå uden om hele muren. Giver, hvor mange stykker der blev lagt.
   */
  bygLinje(navn: string, tern: Tern[]): number {
    // De stykker, der er plads og råd til, regnes fra start som i skyggen.
    const ok: Tern[] = this.linjeSkygge(navn, tern).filter((t) => t.ok).map((t) => [t.kol, t.raek]);
    if (ok.length === 0) return 0;
    const forrest = this.v.byg(SPILLER, navn, ok[0][0], ok[0][1], this.bygherrer());
    if (typeof forrest !== 'object') return 0;
    const arbejdere = this.v.figurer.filter((f) => f.ordre.t === 'byg' && f.ordre.maal === forrest.id);
    const ids = arbejdere.map((f) => f.id);
    const lagt = [forrest];
    for (const [kol, raek] of ok.slice(1)) {
      const b = this.v.byg(SPILLER, navn, kol, raek, ids.length > 0 ? ids : undefined);
      if (typeof b === 'object') lagt.push(b);
    }
    if (arbejdere.length > 0) {
      const a = arbejdere[0];
      const afstand = (b: Bygning) => Math.hypot(b.kol + 0.5 - a.x, b.raek + 0.5 - a.y);
      const naermest = lagt.reduce((m, b) => (afstand(b) < afstand(m) ? b : m));
      this.v.hjaelpByg(ids, naermest.id);
    }
    return lagt.length;
  }

  /** Fjern den valgte bygning (man får halvdelen af prisen igen). Borgen kan ikke fjernes. */
  fjern(): boolean {
    const b = this.bygning();
    if (!b || !this.v.fjern(b.id, SPILLER)) return false;
    this.valgtBygning = null;
    return true;
  }

  /** Kan den valgte bygning fjernes? */
  kanFjernes(): boolean {
    const b = this.bygning();
    return !!b && b.hold === SPILLER && !this.v.egenskaber(b).hjerte;
  }

  /** Midten af det valgte (til at flytte kameraet derhen), i verden. */
  midte(): { x: number; y: number } | null {
    const fs = this.valgte();
    if (fs.length > 0) {
      const x = fs.reduce((s, f) => s + f.x, 0) / fs.length;
      const y = fs.reduce((s, f) => s + f.y, 0) / fs.length;
      return fodpunkt({ x, y });
    }
    const b = this.bygning();
    return b ? tileToScreen(b.kol + (b.s - 1) / 2, b.raek + (b.s - 1) / 2) : null;
  }
}
