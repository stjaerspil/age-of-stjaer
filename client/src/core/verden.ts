/**
 * Verden: selve spillet på ternkortet, uden grafik.
 *
 * - Tiden går i faste trin (TRIN sekunder), så spillet er det samme hver gang og kan testes uden browser.
 * - Bygninger står på hele tern (1x1 eller 2x2). Figurer har en position i tern (midten af ternet (k, r) er
 *   (k + 0.5, r + 0.5)) og går fra tern til tern ad en sti.
 * - Al tilstand, der skal gemmes, ligger i `t` som rene data, og ting henviser til indhold ved navn.
 *   Så kan et spil gemmes som JSON og indlæses igen, også når der er kommet nyt indhold.
 *
 * Ingen Phaser og intet DOM her. Visningen læser figurer, bygninger og hændelser og tegner dem.
 */
import { Kort, TERRAEN, type Terraen } from './kort';
import { fjendtlige, SPILLER, niveauFaktor, type Angreb, type Banetype, type Bevaegelse, type Egenskaber, type Hold, type Katalog, type Pris, type Resultat, type Svaerhed } from './indhold';
import type { Bane } from './bane';
import { kanSejle, TERRAEN_REGLER, vedVand, type Ressource } from './terraen';
import { afstandTilFelt, findSti, omraader, udgangsTern, type Tern } from './sti';

/** Sekunder pr. trin. */
export const TRIN = 0.1;
/** Flest figurer et hold kan have. */
export const MAKS_BEFOLKNING = 60;
/** Højst så meget træ og guld og så mange arbejdere fra start (banen kan ikke bede om mere). */
export const MAKS_START = 5000;
export const MAKS_ARBEJDERE = 10;
/** Flest figurer i kø i en bygning. */
export const MAKS_KOE = 5;
/** Ekstra pris for at gå gennem en fjendes bygning (som så skal væltes først). */
const GENNEM_PRIS = 12;
/** Så tæt skal man være på en bygning (fra midten af figuren til bygningens kant) for at bygge eller aflevere. */
const VED = 0.8;
/** Trampolinen: højst så langt væk søges der efter en, sekunder op på den, og mindste tid i luften. */
const HOP_SOEG = 40;
const HOP_OP = 0.3;
const HOP_LUFT = 1.2;
/** Hvor højt (i tern) en fjende hænger i ørnens kløer. */
const HOLDT_HOEJDE = 0.6;
/** Sekunder en figur lader et mål være, når den ikke kunne nå det. */
const OPGIV_TID = 3;
/** Opgivne mål huskes i figurens ure som "opgivet:<id>", så de kommer med, når spillet gemmes. */
const OPGIVET = 'opgivet:';
/** En fjende, figuren selv har fået øje på, må højst koste så mange tern i stisøgningen. Så er den for langt væk. */
const MAKS_SOEG_SELV = 1500;
/** Så langt væk (tern) leder en arbejder selv efter træ eller guld. */
const SELV_SAML = 25;
/** Så langt væk (tern) leder en arbejder efter det næste fundament, når den er færdig med et. */
const NAESTE_FUNDAMENT = 8;

export type Ordre =
  | { t: 'hvil' }
  /** Gå til et tern. Med jagt angribes fjender, man møder på vejen. */
  | { t: 'gaa'; kol: number; raek: number; jagt: boolean }
  /** selv: figuren har selv fået øje på målet (ikke fået besked på det), så den giver hurtigere op. */
  | { t: 'angrib'; maal: number; selv?: boolean; derefter?: Ordre }
  /** Hent træ eller guld fra ternet. */
  | { t: 'saml'; kol: number; raek: number; tid: number }
  /** Bær lasten hjem, og gå så tilbage til ternet. */
  | { t: 'aflever'; kol: number; raek: number }
  | { t: 'byg'; maal: number; derefter?: Ordre }
  /**
   * Gå hen til en trampolin, og bliv skudt hen til ternet (kol, raek), så derefter kan klares. Mens figuren er i luften,
   * står hoppets start (fra), trampolinens midte (midt) og tiden i luften (tid) i ordren.
   */
  | { t: 'hop'; trampolin: number; kol: number; raek: number; derefter: Ordre; fra?: [number, number]; midt?: [number, number]; tid?: number };

export interface Figur {
  id: number;
  slags: 'figur';
  navn: string;
  hold: Hold;
  x: number;
  y: number;
  liv: number;
  maksLiv: number;
  ordre: Ordre;
  sti: Tern[];
  /** Sekunder til næste slag eller skud. */
  pause: number;
  /** Sekunder til stien må søges igen. */
  stiUr: number;
  last?: { ressource: Ressource; maengde: number };
  /** Evnernes egne ure og tal. */
  ur: Record<string, number>;
}

export interface Bygning {
  id: number;
  slags: 'bygning';
  navn: string;
  hold: Hold;
  kol: number;
  raek: number;
  s: 1 | 2;
  liv: number;
  /** 0 betyder, at den ikke kan væltes. */
  maksLiv: number;
  faerdig: boolean;
  /** Fra 0 til 1, mens den bygges. */
  fremdrift: number;
  koe: { figur: string; tid: number }[];
  pause: number;
  ur: Record<string, number>;
}

export type Ting = Figur | Bygning;

export type Haendelse =
  | { t: 'bygget'; id: number; navn: string; hold: Hold }
  | { t: 'lavet'; id: number; navn: string; hold: Hold }
  | { t: 'vaeltet'; id: number; navn: string; hold: Hold; kol: number; raek: number }
  | { t: 'puf'; id: number; navn: string; hold: Hold; x: number; y: number }
  | { t: 'slag'; fra: number; til: number }
  | { t: 'heler'; fra: number; til: number }
  | { t: 'klap'; fra: number; til: number }
  /** Udkigstårnets klokke ringer: en fjende (maal) nærmer sig. */
  | { t: 'klokke'; id: number; maal: number }
  /** En æselkaravane kom til markedet med en gave. */
  | { t: 'karavane'; id: number; trae: number; guld: number }
  /** En figur (id) hopper fra en trampolin. */
  | { t: 'hop'; id: number; trampolin: number }
  /** Ørnen (id) griber en fjende (maal) og flyver væk med den. */
  | { t: 'greb'; id: number; maal: number }
  /** En port eller vindebro (id) er åbnet eller lukket. */
  | { t: 'port'; id: number; aaben: boolean }
  /** En bygning (id) er opgraderet til et nyt niveau. */
  | { t: 'opgraderet'; id: number; niveau: number }
  /** Ørnen slipper fjenden (maal), som falder ned. */
  | { t: 'slip'; id: number; maal: number }
  | { t: 'aflever'; hold: Hold; ressource: Ressource; maengde: number }
  | { t: 'tomt'; kol: number; raek: number }
  | { t: 'boelge'; hold: Hold; nr: number }
  | { t: 'slut'; resultat: Resultat };

export interface Tilstand {
  tid: number;
  naesteId: number;
  froe: number;
  svaerhed: Svaerhed;
  ressourcer: Pris[];
  /** Ganges på liv og skade for hvert hold (sværhedsgrad). */
  styrke: { liv: number; skade: number }[];
  bygninger: Bygning[];
  figurer: Figur[];
  /** Det, der er tilbage i et træ- eller guldtern, ved ternets nummer (raek * n + kol). Mangler = fuldt. */
  rest: Record<number, number>;
  resultat: Resultat;
  /** Banetypens egen tilstand. */
  banetype: Record<string, unknown>;
  /** Trappen (trappe.ts): de bygninger, hvert hold har bygget færdig i dette spil. Mangler i gamle gemte spil. */
  aabnet?: string[][];
}

export interface Valg {
  svaerhed?: Svaerhed;
  froe?: number;
}

export type ByggeSvar = Bygning | 'ukendt' | 'kan-ikke-bygges' | 'ikke-plads' | 'for-dyr';
export type TraeneSvar = 'ok' | 'kan-ikke' | 'for-dyr' | 'ingen-plads' | 'koe-fuld';

const kopi = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

export class Verden {
  readonly kort: Kort;
  readonly banetype: Banetype;
  readonly t: Tilstand;
  private readonly optaget: Int32Array;
  private readonly indeks = new Map<number, Ting>();
  private haendelser: Haendelse[] = [];
  /** Områder man kan gå i, regnet ud fra terrænet. Regnes igen, når terrænet ændrer sig. */
  private omr?: { nr: Int32Array; stoerrelse: number[] };
  /** Områderne på vandet, hvor skibe kan sejle. */
  private omrVand?: { nr: Int32Array; stoerrelse: number[] };

  constructor(
    readonly katalog: Katalog,
    readonly bane: Omit<Bane, 'ting' | 'kort'> & { kort: Kort; ting?: Bane['ting'] },
    valg: Valg = {},
    gemt?: Tilstand,
  ) {
    const bt = katalog.banetyper.get(bane.banetype);
    if (!bt) throw new Error(`Ukendt banetype: "${bane.banetype}"`);
    this.banetype = bt;
    const n = bane.kort.stoerrelse;
    // Verden får sin egen kopi af kortet, så banen kan startes igen med fuld skov.
    this.kort = new Kort(n);
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) this.kort.saet(k, r, bane.kort.hent(k, r));
    this.optaget = new Int32Array(n * n);
    if (gemt) {
      this.t = gemt;
      for (const b of gemt.bygninger) {
        this.indeks.set(b.id, b);
        this.marker(b, b.id);
      }
      for (const f of gemt.figurer) this.indeks.set(f.id, f);
      return;
    }
    const tal = bane.tal;
    const start: Pris = { trae: klem(tal.trae, 0, MAKS_START, 200), guld: klem(tal.guld, 0, MAKS_START, 150) };
    this.t = {
      tid: 0,
      naesteId: 1,
      froe: (valg.froe ?? 1) >>> 0,
      svaerhed: valg.svaerhed ?? 'normal',
      ressourcer: [{ ...start }, { trae: 0, guld: 0 }, { trae: 0, guld: 0 }],
      styrke: [0, 1, 2].map(() => ({ liv: 1, skade: 1 })),
      bygninger: [],
      figurer: [],
      rest: {},
      resultat: 'igang',
      banetype: {},
    };
    for (const ting of bane.ting ?? []) this.saetBygning(ting.navn, ting.hold, ting.kol, ting.raek, true);
    // Spilleren starter med et par arbejdere ved sin borg.
    const borg = this.hjerter(SPILLER)[0];
    const arbejder = borg && this.egenskaber(borg).laver.find((navn) => this.katalog.egenskaber(navn).samler);
    if (borg && arbejder) {
      for (let i = 0; i < klem(tal.arbejdere, 0, MAKS_ARBEJDERE, 3); i++) {
        // De går selv i gang (som i Borgvogterne): skiftevis træ og guld, så et barn ser, hvad arbejdere gør.
        const f = this.skabVed(arbejder, SPILLER, borg);
        if (f) this.selvSaml(f, i % 2 === 0 ? 'trae' : 'guld');
      }
    }
    this.banetype.start(this);
  }

  // ---------- Opslag ----------

  get tid(): number {
    return this.t.tid;
  }
  get resultat(): Resultat {
    return this.t.resultat;
  }
  get figurer(): readonly Figur[] {
    return this.t.figurer;
  }
  get bygninger(): readonly Bygning[] {
    return this.t.bygninger;
  }
  ting(id: number): Ting | undefined {
    return this.indeks.get(id);
  }
  ressourcer(hold: Hold): Readonly<Pris> {
    return this.t.ressourcer[hold];
  }
  egenskaber(ting: Ting | string): Egenskaber {
    return this.katalog.egenskaber(typeof ting === 'string' ? ting : ting.navn);
  }
  /** Bygningen på et tern, hvis der er en. */
  bygningPaa(kol: number, raek: number): Bygning | undefined {
    if (!this.kort.indenfor(kol, raek)) return undefined;
    const id = this.optaget[raek * this.kort.stoerrelse + kol];
    return id ? (this.indeks.get(id) as Bygning) : undefined;
  }
  /** Holdets hjerter (borge). Er der ingen tilbage, har holdet tabt. */
  hjerter(hold: Hold): Bygning[] {
    return this.t.bygninger.filter((b) => b.hold === hold && b.liv > 0 && this.egenskaber(b).hjerte);
  }
  /** Hvad der er tilbage i et træ- eller guldtern. */
  rest(kol: number, raek: number): number {
    const r = TERRAEN_REGLER[this.kort.hent(kol, raek)];
    if (!r.ressource) return 0;
    return this.t.rest[raek * this.kort.stoerrelse + kol] ?? r.maengde ?? 0;
  }
  /** Hændelserne siden sidst (til lyd og grafik). Listen tømmes. */
  tagHaendelser(): Haendelse[] {
    const h = this.haendelser;
    this.haendelser = [];
    return h;
  }
  /** Et forudsigeligt tilfældigt tal mellem 0 og 1 (mulberry32), som gemmes med spillet. */
  tilfaeldigt(): number {
    this.t.froe = (this.t.froe + 0x6d2b79f5) >>> 0;
    let x = this.t.froe;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  }
  haendelse(h: Haendelse): void {
    this.haendelser.push(h);
    if (this.haendelser.length > 2000) this.haendelser.splice(0, 1000);
  }

  /** Afstanden fra en figur til en ting, i tern. Til en bygning måles til dens kant. */
  afstand(f: { x: number; y: number }, m: Ting): number {
    return m.slags === 'bygning' ? afstandTilFelt(f.x, f.y, m.kol, m.raek, m.s) : Math.hypot(m.x - f.x, m.y - f.y);
  }

  /** Antal figurer (og figurer i kø) og pladser for et hold. */
  befolkning(hold: Hold): { brugt: number; plads: number } {
    let brugt = 0;
    let plads = 0;
    for (const f of this.t.figurer) if (f.hold === hold) brugt++;
    for (const b of this.t.bygninger) {
      if (b.hold !== hold) continue;
      brugt += b.koe.length;
      if (b.faerdig) plads += this.egenskaber(b).husly;
    }
    return { brugt, plads: Math.min(MAKS_BEFOLKNING, plads) };
  }

  kanBetale(hold: Hold, p: Pris): boolean {
    const r = this.t.ressourcer[hold];
    return r.trae >= p.trae && r.guld >= p.guld;
  }
  betal(hold: Hold, p: Pris): void {
    const r = this.t.ressourcer[hold];
    r.trae -= p.trae;
    r.guld -= p.guld;
  }
  giv(hold: Hold, p: Partial<Pris>): void {
    const r = this.t.ressourcer[hold];
    r.trae += p.trae ?? 0;
    r.guld += p.guld ?? 0;
  }

  /**
   * Byt på et færdigt marked: giv `fra` og få det andet. Svarer false, hvis holdet intet marked har
   * eller ikke har nok at give.
   */
  handel(hold: Hold, fra: Ressource): boolean {
    const marked = this.bygninger.find((b) => b.hold === hold && b.faerdig && this.egenskaber(b).marked);
    const m = marked && this.egenskaber(marked).marked;
    if (!m) return false;
    const r = this.t.ressourcer[hold];
    if (r[fra] < m.give) return false;
    r[fra] -= m.give;
    r[fra === 'trae' ? 'guld' : 'trae'] += m.faa;
    return true;
  }

  // ---------- Bygninger ----------

  /** Kan bygningen stå med øverste venstre hjørne i (kol, raek)? */
  kanPlacere(navn: string, kol: number, raek: number): boolean {
    const d = this.katalog.bygninger.get(navn);
    if (!d) return false;
    for (let r = raek; r < raek + d.stoerrelse; r++) {
      for (let k = kol; k < kol + d.stoerrelse; k++) {
        if (!this.kort.indenfor(k, r) || this.bygningPaa(k, r)) return false;
        const t = this.kort.hent(k, r);
        if (d.staarPaa ? !d.staarPaa.includes(t) : !TERRAEN_REGLER[t].byg) return false;
      }
    }
    return !d.vedVand || vedVand(this.kort, kol, raek, d.stoerrelse);
  }

  /**
   * Spilleren bygger: betaler, lægger fundamentet og sender arbejdere derhen.
   * Uden arbejdere sendes den nærmeste ledige arbejder.
   */
  byg(hold: Hold, navn: string, kol: number, raek: number, arbejdere?: number[]): ByggeSvar {
    const d = this.katalog.bygninger.get(navn);
    if (!d) return 'ukendt';
    if (!d.kanBygges) return 'kan-ikke-bygges';
    if (!this.kanPlacere(navn, kol, raek)) return 'ikke-plads';
    if (!this.kanBetale(hold, d.pris)) return 'for-dyr';
    this.betal(hold, d.pris);
    const b = this.saetBygning(navn, hold, kol, raek, false)!;
    let ids = arbejdere?.filter((id) => {
      const f = this.indeks.get(id);
      return f?.slags === 'figur' && f.hold === hold && this.egenskaber(f).bygger;
    });
    if (!ids || ids.length === 0) {
      const ledig = this.naermesteArbejder(hold, kol + d.stoerrelse / 2, raek + d.stoerrelse / 2);
      ids = ledig ? [ledig.id] : [];
    }
    this.hjaelpByg(ids, b.id);
    return b;
  }

  /** Sæt en bygning direkte (fra banen, fra fjenden eller i tests). faerdig=false giver et fundament. */
  saetBygning(navn: string, hold: Hold, kol: number, raek: number, faerdig: boolean): Bygning | null {
    const d = this.katalog.bygninger.get(navn);
    if (!d || !this.kanPlacere(navn, kol, raek)) return null;
    const maksLiv = Math.round(d.liv * this.t.styrke[hold].liv);
    const b: Bygning = {
      id: this.t.naesteId++,
      slags: 'bygning',
      navn,
      hold,
      kol,
      raek,
      s: d.stoerrelse,
      liv: faerdig || maksLiv === 0 ? maksLiv : Math.max(1, Math.round(maksLiv * 0.1)),
      maksLiv,
      faerdig,
      fremdrift: faerdig ? 1 : 0,
      koe: [],
      pause: 0,
      ur: {},
    };
    this.t.bygninger.push(b);
    this.indeks.set(b.id, b);
    this.marker(b, b.id);
    // Figurer, der står hvor bygningen kommer, går et skridt til siden.
    for (const f of this.t.figurer) {
      if (this.egenskaber(f).bevaegelse.flyver) continue;
      if (Math.floor(f.x) >= kol && Math.floor(f.x) < kol + b.s && Math.floor(f.y) >= raek && Math.floor(f.y) < raek + b.s) {
        const fri = this.ledigtTernVed(b, f.navn);
        if (fri) [f.x, f.y] = [fri[0] + 0.5, fri[1] + 0.5];
        f.sti = [];
      }
    }
    return b;
  }

  /** Fjern sin egen bygning og få halvdelen af prisen igen. Borgen kan ikke fjernes. */
  fjern(id: number, hold: Hold = SPILLER): boolean {
    const b = this.indeks.get(id);
    if (!b || b.slags !== 'bygning' || b.hold !== hold || this.egenskaber(b).hjerte) return false;
    const d = this.katalog.bygninger.get(b.navn);
    if (d) this.giv(hold, { trae: Math.floor(d.pris.trae / 2), guld: Math.floor(d.pris.guld / 2) });
    for (const k of b.koe) {
      const fd = this.katalog.figurer.get(k.figur);
      if (fd) this.giv(hold, fd.pris);
    }
    b.koe = [];
    b.liv = 0;
    b.maksLiv = Math.max(1, b.maksLiv);
    this.ryd();
    return true;
  }

  /** Lav en figur i en bygning. Den kommer ud, når tiden er gået. */
  traen(bygningId: number, figur: string): TraeneSvar {
    const b = this.indeks.get(bygningId);
    const d = this.katalog.figurer.get(figur);
    if (!b || b.slags !== 'bygning' || !b.faerdig || !d || !this.egenskaber(b).laver.includes(figur)) return 'kan-ikke';
    if (b.koe.length >= MAKS_KOE) return 'koe-fuld';
    const bef = this.befolkning(b.hold);
    if (bef.brugt >= bef.plads) return 'ingen-plads';
    if (!this.kanBetale(b.hold, d.pris)) return 'for-dyr';
    this.betal(b.hold, d.pris);
    b.koe.push({ figur, tid: d.traeningstid });
    return 'ok';
  }

  private marker(b: Bygning, id: number): void {
    const n = this.kort.stoerrelse;
    for (let r = b.raek; r < b.raek + b.s; r++) for (let k = b.kol; k < b.kol + b.s; k++) this.optaget[r * n + k] = id;
  }

  // ---------- Figurer ----------

  /** Sæt en figur direkte på kortet (midten af ternet). */
  skab(navn: string, hold: Hold, kol: number, raek: number): Figur | null {
    const d = this.katalog.figurer.get(navn);
    if (!d || !this.kort.indenfor(kol, raek)) return null;
    const maksLiv = Math.max(1, Math.round(d.liv * this.t.styrke[hold].liv));
    const f: Figur = { id: this.t.naesteId++, slags: 'figur', navn, hold, x: kol + 0.5, y: raek + 0.5, liv: maksLiv, maksLiv, ordre: { t: 'hvil' }, sti: [], pause: 0, stiUr: 0, ur: {} };
    this.t.figurer.push(f);
    this.indeks.set(f.id, f);
    this.haendelse({ t: 'lavet', id: f.id, navn, hold });
    return f;
  }

  /** Sæt en figur på et ledigt tern ved en bygning. */
  skabVed(navn: string, hold: Hold, b: Bygning): Figur | null {
    const fri = this.ledigtTernVed(b, navn);
    return fri ? this.skab(navn, hold, fri[0], fri[1]) : null;
  }

  /**
   * Et tern ved bygningen, hvor figuren kan stå. Gående figurer kommer aldrig ud i en lille lomme af græs,
   * de ikke kan komme væk fra (se udgangsTern).
   */
  ledigtTernVed(b: Bygning, figur: string): Tern | null {
    const n = this.kort.stoerrelse;
    const bev = this.katalog.figurer.has(figur) ? this.egenskaber(figur).bevaegelse : undefined;
    const flyver = !!bev?.flyver;
    // Skibe sættes i vandet ved siden af havnen, i det største stykke vand.
    if (bev?.sejler) return this.vandVed(b, bev);
    this.omr ??= omraader(n, (k, r) => TERRAEN_REGLER[this.kort.hent(k, r)].gaa);
    if (flyver) return udgangsTern(b.kol, b.raek, b.s, n, { nr: new Int32Array(n * n), stoerrelse: [n * n] }, (k, r) => !this.bygningPaa(k, r));
    // Helst et område, der hænger sammen med spillerens borg, så fjender altid kan nå den, og arbejdere kan komme rundt.
    const ved = new Set<number>();
    for (const h of this.hjerter(SPILLER)) {
      for (let r = h.raek - 1; r <= h.raek + h.s; r++) {
        for (let k = h.kol - 1; k <= h.kol + h.s; k++) if (this.kort.indenfor(k, r) && this.omr.nr[r * n + k] >= 0) ved.add(this.omr.nr[r * n + k]);
      }
    }
    return udgangsTern(b.kol, b.raek, b.s, n, this.omr, (k, r) => !this.bygningPaa(k, r), ved);
  }

  /** Et frit vandtern lige op ad bygningens sider, i det største stykke vand (havnen sætter skibe i vandet). */
  private vandVed(b: Bygning, bev: Bevaegelse): Tern | null {
    const n = this.kort.stoerrelse;
    const omr = this.omraaderFor(bev);
    let bedst: Tern | null = null;
    let stoerst = 0;
    for (let i = 0; i < b.s; i++) {
      for (const [k, r] of [[b.kol + i, b.raek - 1], [b.kol + i, b.raek + b.s], [b.kol - 1, b.raek + i], [b.kol + b.s, b.raek + i]] as Tern[]) {
        if (!this.kort.indenfor(k, r) || !kanSejle(this.kort.hent(k, r)) || this.bygningPaa(k, r)) continue;
        const o = omr.nr[r * n + k];
        const str = o >= 0 ? omr.stoerrelse[o] : 0;
        if (str > stoerst) [bedst, stoerst] = [[k, r], str];
      }
    }
    return bedst;
  }

  /** Det vandtern i skibets eget stykke vand, der ligger nærmest (kol, raek). */
  private naermesteVand(f: Figur, kol: number, raek: number): Tern | null {
    const n = this.kort.stoerrelse;
    const omr = this.omraaderFor(this.egenskaber(f).bevaegelse);
    const mit = omr.nr[Math.floor(f.y) * n + Math.floor(f.x)];
    if (mit === undefined || mit < 0) return null;
    let bedst: Tern | null = null;
    let bd = Infinity;
    for (let r = 0; r < n; r++) {
      for (let k = 0; k < n; k++) {
        if (omr.nr[r * n + k] !== mit || this.bygningPaa(k, r)) continue;
        const d = (k - kol) ** 2 + (r - raek) ** 2;
        if (d < bd) [bedst, bd] = [[k, r], d];
      }
    }
    return bedst;
  }

  private naermesteArbejder(hold: Hold, x: number, y: number): Figur | undefined {
    let bedst: Figur | undefined;
    let bd = Infinity;
    for (const f of this.t.figurer) {
      // En arbejder på vej over en trampolin forstyrres ikke.
      if (f.hold !== hold || !this.egenskaber(f).bygger || f.ordre.t === 'byg' || f.ordre.t === 'hop') continue;
      // Ledige arbejdere først, så dem der samler.
      const d = Math.hypot(f.x - x, f.y - y) + (f.ordre.t === 'hvil' ? 0 : 1000);
      if (d < bd) {
        bd = d;
        bedst = f;
      }
    }
    return bedst;
  }

  private figurerMed(ids: Iterable<number>): Figur[] {
    const ud: Figur[] = [];
    for (const id of ids) {
      const f = this.indeks.get(id);
      // En figur i luften over en trampolin kan ikke få en ny ordre, før den er landet.
      if (f?.slags === 'figur' && f.liv > 0 && !this.iLuften(f) && !this.holdtAf(f)) ud.push(f);
    }
    return ud;
  }

  private saetOrdre(f: Figur, o: Ordre): void {
    f.ordre = o;
    f.sti = [];
    f.stiUr = 0;
  }

  /** Gå til et tern. Flere figurer fordeles på ternene omkring. Med jagt angribes fjender på vejen. */
  flyt(ids: Iterable<number>, kol: number, raek: number, jagt = false): void {
    const fs = this.figurerMed(ids);
    // Skibe fordeles på vandet, alle andre på land.
    for (const sejler of [false, true]) {
      const gruppe = fs.filter((f) => !!this.egenskaber(f).bevaegelse.sejler === sejler);
      const pladser = this.ternOmkring(kol, raek, gruppe.length, sejler ? kanSejle : (t) => TERRAEN_REGLER[t].gaa);
      gruppe.forEach((f, i) => {
        // Et skib, der ikke har vand ved det sted, der blev trykket på, sejler så tæt på som muligt.
        const omr = sejler ? this.omraaderFor(this.egenskaber(f).bevaegelse) : undefined;
        const n = this.kort.stoerrelse;
        let plads: Tern | undefined = pladser[i];
        if (omr && (!plads || omr.nr[plads[1] * n + plads[0]] !== omr.nr[Math.floor(f.y) * n + Math.floor(f.x)])) plads = this.naermesteVand(f, kol, raek) ?? undefined;
        const [k, r] = plads ?? [kol, raek];
        this.saetOrdre(f, { t: 'gaa', kol: k, raek: r, jagt });
      });
    }
  }

  /** Angrib en figur eller bygning. */
  angrib(ids: Iterable<number>, maalId: number): void {
    const m = this.indeks.get(maalId);
    if (!m) return;
    // Ingen angriber det, der ikke kan rammes, og den, der kun slår én gang, spilder ikke slaget på en bygning.
    if (m.slags === 'figur' && this.egenskaber(m).usaarlig) return;
    for (const f of this.figurerMed(ids)) {
      const e = this.egenskaber(f);
      if (!e.angreb || !fjendtlige(f.hold, m.hold) || (e.engangs && m.slags === 'bygning')) continue;
      this.saetOrdre(f, { t: 'angrib', maal: maalId });
    }
  }

  /**
   * Kald en figur til at angribe et mål og bagefter gøre `derefter` (fx gå tilbage til sin plads).
   * Som når figuren selv får øje på målet, giver den hurtigt op, hvis målet ikke kan nås.
   */
  kald(f: Figur, maalId: number, derefter: Ordre): void {
    const m = this.indeks.get(maalId);
    if (!m || !this.egenskaber(f).angreb || !fjendtlige(f.hold, m.hold) || this.iLuften(f) || this.holdtAf(f)) return;
    if (m.slags === 'figur' && this.egenskaber(m).usaarlig) return;
    this.saetOrdre(f, { t: 'angrib', maal: maalId, selv: true, derefter });
  }

  /** Hent træ eller guld fra et tern. */
  saml(ids: Iterable<number>, kol: number, raek: number): void {
    if (!this.kort.indenfor(kol, raek) || !TERRAEN_REGLER[this.kort.hent(kol, raek)].ressource) return;
    for (const f of this.figurerMed(ids)) if (this.egenskaber(f).samler) this.saetOrdre(f, { t: 'saml', kol, raek, tid: 0 });
  }

  /**
   * Spillerens arbejdere går selv i gang: til det nærmeste træ eller guld. Uden `slags` tages det, færrest
   * arbejdere henter i forvejen (træ ved lige mange), så der kommer nogenlunde lige meget af hver.
   * Findes den slags ikke i nærheden, tages den anden. Findes ingen af dem, bliver arbejderen stående.
   */
  selvSaml(f: Figur, slags?: Ressource): boolean {
    if (f.hold !== SPILLER || !this.egenskaber(f).samler) return false;
    let foerst = slags;
    if (!foerst) {
      let trae = 0;
      let guld = 0;
      for (const a of this.t.figurer) {
        if (a === f || a.hold !== f.hold || !this.egenskaber(a).samler) continue;
        const o = a.ordre.t === 'byg' ? a.ordre.derefter : a.ordre;
        if (o?.t !== 'saml' && o?.t !== 'aflever') continue;
        if ((a.last?.ressource ?? (a.ur.samler === 1 ? 'guld' : 'trae')) === 'guld') guld++;
        else trae++;
      }
      foerst = trae <= guld ? 'trae' : 'guld';
    }
    const maal = this.findRessource(foerst, f.x, f.y, SELV_SAML) ?? this.findRessource(foerst === 'trae' ? 'guld' : 'trae', f.x, f.y, SELV_SAML);
    if (!maal) return false;
    this.saetOrdre(f, { t: 'saml', kol: maal[0], raek: maal[1], tid: 0 });
    // Så de næste arbejdere kan se, hvad denne er på vej efter, før den når frem.
    f.ur.samler = TERRAEN_REGLER[this.kort.hent(maal[0], maal[1])].ressource === 'guld' ? 1 : 0;
    return true;
  }

  /** Hjælp med at bygge en bygning. Bagefter går arbejderen tilbage til det, den lavede. */
  hjaelpByg(ids: Iterable<number>, bygningId: number): void {
    const b = this.indeks.get(bygningId);
    if (!b || b.slags !== 'bygning' || b.faerdig) return;
    for (const f of this.figurerMed(ids)) {
      if (!this.egenskaber(f).bygger || f.hold !== b.hold) continue;
      // Det, arbejderen lavede før, huskes, også når den allerede var ved at bygge noget andet.
      const foer = f.ordre.t === 'saml' || f.ordre.t === 'aflever' ? kopi(f.ordre) : f.ordre.t === 'byg' ? f.ordre.derefter : undefined;
      this.saetOrdre(f, { t: 'byg', maal: b.id, derefter: foer });
    }
  }

  /** Op til antal tern omkring (kol, raek), som kan betrædes, de nærmeste først. */
  private ternOmkring(kol: number, raek: number, antal: number, ok: (t: Terraen) => boolean): Tern[] {
    const ud: Tern[] = [];
    for (let ring = 0; ring <= 6 && ud.length < antal; ring++) {
      for (let r = raek - ring; r <= raek + ring && ud.length < antal; r++) {
        for (let k = kol - ring; k <= kol + ring && ud.length < antal; k++) {
          if (Math.max(Math.abs(k - kol), Math.abs(r - raek)) !== ring) continue;
          if (this.kort.indenfor(k, r) && !this.bygningPaa(k, r) && ok(this.kort.hent(k, r))) ud.push([k, r]);
        }
      }
    }
    return ud;
  }

  /** Den nærmeste fjende inden for en afstand: figurer først, så bygninger, der kan væltes. */
  findFjende(fra: { x: number; y: number; hold: Hold }, afstand: number, ogsaaBygninger = true, ok?: (m: Ting) => boolean): Ting | undefined {
    let bedst: Ting | undefined;
    let bd = afstand;
    for (const f of this.t.figurer) {
      if (f.liv <= 0 || !fjendtlige(fra.hold, f.hold) || (ok && !ok(f)) || this.egenskaber(f).usaarlig) continue;
      const d = Math.hypot(f.x - fra.x, f.y - fra.y);
      if (d <= bd) {
        bd = d;
        bedst = f;
      }
    }
    if (bedst || !ogsaaBygninger) return bedst;
    bd = afstand;
    for (const b of this.t.bygninger) {
      if (b.liv <= 0 || b.maksLiv === 0 || !fjendtlige(fra.hold, b.hold) || (ok && !ok(b))) continue;
      const d = this.afstand(fra, b);
      if (d <= bd) {
        bd = d;
        bedst = b;
      }
    }
    return bedst;
  }

  /** Holdets styrke: alle holdets slag og skud ganges med dette (sværere baner giver fjenden mere). */
  skadeStyrke(hold: Hold): number {
    return this.t.styrke[hold].skade;
  }

  /** Gør skade. Bygninger med 0 liv (fx fjendeporte) kan ikke skades. */
  skade(m: Ting, maengde: number): void {
    if (m.liv <= 0 || (m.slags === 'bygning' && m.maksLiv === 0)) return;
    if (m.slags === 'figur' && this.egenskaber(m).usaarlig) return;
    m.liv -= maengde;
  }

  /**
   * Et slag eller skud rammer målet `m` med `grund` skade (ganget med `modBygning` mod en bygning).
   * Har angrebet et område, rammes også alle fjendens figurer på jorden tæt på målet, med fuld skade.
   */
  private ram(hold: Hold, m: Ting, a: Angreb, grund: number): void {
    this.skade(m, grund * (m.slags === 'bygning' ? a.modBygning : 1));
    // Kuglen falder på jorden: rammer den en flyver, er der ingen andre at ramme.
    if (!a.omraade || (m.slags === 'figur' && this.egenskaber(m).bevaegelse.flyver)) return;
    for (const f of this.t.figurer) {
      if (f === m || !fjendtlige(hold, f.hold) || f.liv <= 0) continue;
      if (this.egenskaber(f).bevaegelse.flyver) continue;
      // Fra en figur måles fra dens midte, fra en bygning fra dens kant (så store bygninger ikke er sikre).
      const dx = m.slags === 'figur' ? f.x - m.x : Math.max(m.kol - f.x, 0, f.x - (m.kol + m.s));
      const dy = m.slags === 'figur' ? f.y - m.y : Math.max(m.raek - f.y, 0, f.y - (m.raek + m.s));
      if (Math.hypot(dx, dy) <= a.omraade) this.skade(f, grund);
    }
  }

  /** Giv liv tilbage, højst til fuldt liv. */
  hel(m: Ting, maengde: number): void {
    if (m.liv > 0) m.liv = Math.min(m.maksLiv, m.liv + maengde);
  }

  // ---------- Tiden går ----------

  /** Ét trin på TRIN sekunder. */
  trin(): void {
    if (this.t.resultat !== 'igang') return;
    const dt = TRIN;
    this.banetype.trin(this, dt);
    for (const b of [...this.t.bygninger]) if (b.liv > 0 || b.maksLiv === 0) this.opdaterBygning(b, dt);
    for (const f of [...this.t.figurer]) if (f.liv > 0) this.opdaterFigur(f, dt);
    this.ryd();
    this.t.tid = Math.round((this.t.tid + dt) * 1000) / 1000;
    const res = this.banetype.resultat(this);
    if (res !== 'igang') {
      this.t.resultat = res;
      this.haendelse({ t: 'slut', resultat: res });
    }
  }

  /** Lad tiden gå et antal sekunder (eller til spillet er slut). */
  koer(sekunder: number): void {
    const n = Math.round(sekunder / TRIN);
    for (let i = 0; i < n && this.t.resultat === 'igang'; i++) this.trin();
  }

  private opdaterBygning(b: Bygning, dt: number): void {
    if (!b.faerdig) return;
    const e = this.egenskaber(b);
    const forrest = b.koe[0];
    if (forrest) {
      forrest.tid -= dt;
      if (forrest.tid <= 0) {
        const ny = this.skabVed(forrest.figur, b.hold, b);
        if (ny) {
          b.koe.shift();
          this.selvSaml(ny);
        }
      }
    }
    if (e.angreb) {
      b.pause -= dt;
      if (b.pause <= 0) {
        // Et opgraderet tårn skyder længere og hårdere.
        const niveau = e.opgraderes?.kunUdseende ? 1 : this.niveau(b);
        const raekkevidde = e.angreb.raekkevidde * niveauFaktor(niveau, 'raekkevidde');
        const m = this.findFjende({ x: b.kol + b.s / 2, y: b.raek + b.s / 2, hold: b.hold }, raekkevidde + b.s / 2, false);
        if (m && this.afstand(m as Figur, b) <= raekkevidde) {
          this.ram(b.hold, m, e.angreb, e.angreb.skade * niveauFaktor(niveau, 'skade') * this.t.styrke[b.hold].skade);
          this.haendelse({ t: 'slag', fra: b.id, til: m.id });
          b.pause = e.angreb.pause;
        }
      }
    }
    for (const { evne, tal } of e.medTrin) evne.trin!(this, b, tal, dt);
  }

  // ---------- Opgradering ----------

  /** Bygningens niveau: 1 for en ny bygning, op til 3. */
  niveau(b: Ting): number {
    return b.slags === 'bygning' ? (b.ur.niveau ?? 1) : 1;
  }

  /** Prisen for at opgradere bygningen ét niveau, eller null, hvis den ikke kan opgraderes mere. */
  opgraderPris(b: Ting): Pris | null {
    const o = b.slags === 'bygning' ? this.egenskaber(b).opgraderes : undefined;
    const n = this.niveau(b);
    if (!o || n >= o.niveauer) return null;
    const gange = o.fast ? 1 : n;
    return { trae: o.pris.trae * gange, guld: o.pris.guld * gange };
  }

  /** Kan holdet opgradere bygningen nu (egen, færdig, ikke væltet og ikke på sidste niveau)? */
  kanOpgradere(b: Ting, hold: Hold = SPILLER): boolean {
    return b.slags === 'bygning' && b.hold === hold && b.faerdig && b.liv > 0 && this.opgraderPris(b) !== null;
  }

  /**
   * Det, en opgradering rammer: bygningen selv, eller for en mur hele det sammenhængende stykke mur på samme niveau
   * (som i version 1), så barnet ikke skal trykke på hvert stykke.
   */
  opgraderSaet(b: Bygning, hold: Hold = SPILLER): Bygning[] {
    if (!this.kanOpgradere(b, hold)) return [];
    if (!this.katalog.bygninger.get(b.navn)?.traekkes) return [b];
    const ud = [b];
    const set = new Set([b.id]);
    for (let i = 0; i < ud.length; i++) {
      const c = ud[i];
      for (const [dk, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = this.bygningPaa(c.kol + dk, c.raek + dr);
        if (!n || set.has(n.id) || n.navn !== b.navn || this.niveau(n) !== this.niveau(b) || !this.kanOpgradere(n, hold)) continue;
        set.add(n.id);
        ud.push(n);
      }
    }
    return ud;
  }

  /** Opgradér bygningen (eller så meget af muren, der er råd til). Svarer, hvor mange stykker der blev opgraderet. */
  opgrader(id: number, hold: Hold = SPILLER): number {
    const b = this.indeks.get(id);
    if (!b || b.slags !== 'bygning') return 0;
    let antal = 0;
    for (const x of this.opgraderSaet(b, hold)) {
      const p = this.opgraderPris(x)!;
      if (!this.kanBetale(hold, p)) break;
      this.betal(hold, p);
      x.ur.niveau = this.niveau(x) + 1;
      const d = this.katalog.bygninger.get(x.navn)!;
      const foer = x.maksLiv;
      const livNiveau = this.egenskaber(x).opgraderes?.kunUdseende ? 1 : x.ur.niveau;
      x.maksLiv = Math.max(1, Math.round(d.liv * niveauFaktor(livNiveau, 'liv') * this.t.styrke[x.hold].liv));
      x.liv += x.maksLiv - foer;
      this.haendelse({ t: 'opgraderet', id: x.id, niveau: x.ur.niveau });
      antal++;
    }
    return antal;
  }

  /** Er bygningen en åben port eller vindebro? */
  erAaben(b: Ting): boolean {
    return b.slags === 'bygning' && b.ur.aaben === 1;
  }

  /** Kan bygningen laves om til en port (eller tilbage igen) af holdet? */
  kanSkiftePort(b: Ting, hold: Hold = SPILLER): boolean {
    return b.slags === 'bygning' && b.hold === hold && b.faerdig && b.liv > 0 && !!this.egenskaber(b).port;
  }

  /**
   * Lav en mur om til en port, eller en voldgrav til en vindebro, eller tilbage igen. Lukkes den, mens nogen går
   * igennem, kommer de ud på det nærmeste frie tern.
   */
  skiftPort(id: number, hold: Hold = SPILLER): boolean {
    const b = this.indeks.get(id);
    if (!b || b.slags !== 'bygning' || !this.kanSkiftePort(b, hold)) return false;
    if (this.erAaben(b)) delete b.ur.aaben;
    else b.ur.aaben = 1;
    if (!this.erAaben(b)) {
      for (const f of this.t.figurer) {
        const bv = this.egenskaber(f).bevaegelse;
        if (f.liv <= 0 || bv.flyver || bv.klatrer || this.bygningPaa(Math.floor(f.x), Math.floor(f.y)) !== b) continue;
        const fri = this.naermesteFri(f, Math.floor(f.x), Math.floor(f.y));
        if (fri) [f.x, f.y] = [fri[0] + 0.5, fri[1] + 0.5];
        f.sti = [];
        f.stiUr = 0;
      }
    }
    for (const f of this.t.figurer) {
      if (f.liv <= 0) continue;
      f.sti = [];
      f.stiUr = 0;
    }
    this.haendelse({ t: 'port', id: b.id, aaben: this.erAaben(b) });
    return true;
  }

  /** Står figuren inde i en bygning, den går igennem (en åben port, eller en klatrer på en mur)? Så skal den videre. */
  private iGennemgang(f: Figur, e: Egenskaber): boolean {
    if (e.bevaegelse.flyver) return false;
    const b = this.bygningPaa(Math.floor(f.x), Math.floor(f.y));
    return !!b && this.gennemgang(f, e, b);
  }

  /** Kan figuren gå gennem bygningen? Egne åbne porte og vindebroer, og en klatrer over alt. */
  private gennemgang(f: Figur, e: Egenskaber, b: Bygning): boolean {
    return !!e.bevaegelse.klatrer || (b.hold === f.hold && this.erAaben(b));
  }

  /** Hænger figuren i ørnens kløer? */
  holdtAf(f: Figur): boolean {
    return f.ur.holdtAf !== undefined;
  }

  /** Kan ørnen gribe figuren? Ikke flyvere, jordhajer, eller en, der allerede hænger i kløer eller hopper. */
  private kanLoeftes(m: Figur): boolean {
    const e = this.egenskaber(m);
    return !e.bevaegelse.flyver && !e.bevaegelse.sejler && !e.usaarlig && !this.holdtAf(m) && !this.iLuften(m);
  }

  /** Lad figuren falde ned, hvor den er: på det nærmeste tern, den kan stå på. */
  private land(f: Figur): void {
    delete f.ur.holdtAf;
    delete f.ur.hoejde;
    const n = this.kort.stoerrelse;
    const k = Math.min(n - 1, Math.max(0, Math.floor(f.x)));
    const r = Math.min(n - 1, Math.max(0, Math.floor(f.y)));
    if (!this.kanBetraede(f, k, r)) {
      const fri = this.naermesteFri(f, k, r);
      if (fri) [f.x, f.y] = [fri[0] + 0.5, fri[1] + 0.5];
    }
    this.saetOrdre(f, { t: 'hvil' });
  }

  /** Det nærmeste tern, figuren kan stå på, søgt i ringe ud fra (kol, raek), så langt det skal være. */
  private naermesteFri(f: Figur, kol: number, raek: number): Tern | null {
    const n = this.kort.stoerrelse;
    for (let ring = 1; ring < n; ring++) {
      let bedst: Tern | null = null;
      let bd = Infinity;
      for (let r = raek - ring; r <= raek + ring; r++) {
        for (let k = kol - ring; k <= kol + ring; k++) {
          if (Math.max(Math.abs(k - kol), Math.abs(r - raek)) !== ring || !this.kanBetraede(f, k, r)) continue;
          const d = Math.hypot(k - kol, r - raek);
          if (d < bd) [bedst, bd] = [[k, r], d];
        }
      }
      if (bedst) return bedst;
    }
    return null;
  }

  /** Ørnen griber `m` og flyver `afstand` tern væk med den, væk fra sit holds borg. */
  private grib(f: Figur, m: Figur, afstand: number): void {
    f.ur.baerer = m.id;
    m.ur.holdtAf = f.id;
    m.ur.hoejde = HOLDT_HOEJDE;
    m.sti = [];
    const hjem = this.hjerter(f.hold)[0];
    const [hx, hy] = hjem ? [hjem.kol + hjem.s / 2, hjem.raek + hjem.s / 2] : [this.kort.stoerrelse / 2, this.kort.stoerrelse / 2];
    let dx = m.x - hx;
    let dy = m.y - hy;
    const l = Math.hypot(dx, dy) || 1;
    [dx, dy] = [dx / l, dy / l];
    const n = this.kort.stoerrelse;
    // Det længste stykke ud ad linjen, hvor fjenden kan stå, når den bliver sluppet (aldrig midt i en sø).
    let [kol, raek] = [Math.floor(m.x), Math.floor(m.y)];
    for (let a = afstand; a >= 1; a--) {
      const k = Math.min(n - 2, Math.max(1, Math.floor(m.x + dx * a)));
      const r = Math.min(n - 2, Math.max(1, Math.floor(m.y + dy * a)));
      if (this.kanBetraede(m, k, r)) {
        [kol, raek] = [k, r];
        break;
      }
    }
    this.saetOrdre(f, { t: 'gaa', kol, raek, jagt: false });
    this.haendelse({ t: 'greb', id: f.id, maal: m.id });
  }

  /** Er figuren i luften over en trampolin? */
  iLuften(f: Figur): boolean {
    return f.ordre.t === 'hop' && f.ordre.tid !== undefined;
  }

  /** Lad en figur stå helt stille et antal sekunder (fx mens den klapper en kat). */
  staaStille(f: Figur, sekunder: number): void {
    f.ur.stilleTil = Math.max(f.ur.stilleTil ?? 0, this.t.tid + sekunder);
  }

  /** Står figuren stille lige nu? */
  staarStille(f: Figur): boolean {
    return (f.ur.stilleTil ?? 0) > this.t.tid;
  }

  private opdaterFigur(f: Figur, dt: number): void {
    const e = this.egenskaber(f);
    f.pause -= dt;
    f.stiUr -= dt;
    // Hænger den i ørnens kløer, følger den med ørnen og kan intet gøre, heller ikke bruge sine evner.
    // Er ørnen væk, falder den ned.
    if (f.ur.holdtAf !== undefined) {
      const h = this.indeks.get(f.ur.holdtAf);
      if (h && h.slags === 'figur' && h.liv > 0 && h.ur.baerer === f.id) {
        [f.x, f.y] = [h.x, h.y];
        return;
      }
      this.land(f);
    }
    for (const { evne, tal } of e.medTrin) evne.trin!(this, f, tal, dt);
    // Ørnen er fremme (eller har fået en anden ordre): den slipper fjenden, som tager skade, når den falder.
    if (f.ur.baerer !== undefined) {
      const m = this.indeks.get(f.ur.baerer);
      if (!m || m.slags !== 'figur' || m.liv <= 0 || m.ur.holdtAf !== f.id) {
        // Fjenden i kløerne er væk: ørnen bliver, hvor den er.
        delete f.ur.baerer;
        if (f.ordre.t === 'gaa') f.ordre = { t: 'hvil' };
      } else if (f.ordre.t !== 'gaa') {
        delete f.ur.baerer;
        this.land(m);
        if (e.angreb) this.skade(m, e.angreb.skade * this.t.styrke[f.hold].skade);
        this.haendelse({ t: 'slip', id: f.id, maal: m.id });
      }
    }
    // Er den i luften over en trampolin, flyver den videre, uanset hvad.
    if (f.ordre.t === 'hop' && this.iLuften(f)) return this.hopTrin(f, f.ordre, e, dt);
    // Står den stille (fx og klapper en kat), går og slås den ikke, men dens egne evner (fx at hele) virker stadig.
    if (this.staarStille(f)) return;
    const o = f.ordre;
    switch (o.t) {
      case 'hvil': {
        if (!e.angreb) return;
        const syn = this.katalog.figurer.get(f.navn)?.syn ?? 6;
        const m = this.findFjende(f, syn, angriberBygninger(e), this.ikkeOpgivet(f, dt));
        if (m) f.ordre = { t: 'angrib', maal: m.id, selv: true };
        return;
      }
      case 'gaa':
        return this.gaa(f, o, e, dt);
      case 'angrib':
        return this.angribTrin(f, o, e, dt);
      case 'saml':
        return this.samlTrin(f, o, e, dt);
      case 'aflever':
        return this.afleverTrin(f, o, e, dt);
      case 'byg':
        return this.bygTrin(f, o, e, dt);
      case 'hop':
        return this.hopTrin(f, o, e, dt);
    }
  }

  /**
   * Fjender, figuren ikke lige har opgivet. Kunne den ikke nå et mål (fx en fjende på en ø), springes netop det mål
   * over et stykke tid, så stien ikke søges hvert trin. Alle andre fjender angriber den stadig.
   */
  private ikkeOpgivet(f: Figur, dt: number): ((m: Ting) => boolean) | undefined {
    const opgivne = new Set<number>();
    for (const noegle of Object.keys(f.ur)) {
      if (!noegle.startsWith(OPGIVET)) continue;
      f.ur[noegle] -= dt;
      if (f.ur[noegle] <= 0) delete f.ur[noegle];
      else opgivne.add(Number(noegle.slice(OPGIVET.length)));
    }
    return opgivne.size > 0 ? (m) => !opgivne.has(m.id) : undefined;
  }

  private gaa(f: Figur, o: Extract<Ordre, { t: 'gaa' }>, e: Egenskaber, dt: number): void {
    if (o.jagt && e.angreb) {
      const syn = this.katalog.figurer.get(f.navn)?.syn ?? 6;
      const m = this.findFjende(f, syn, angriberBygninger(e), this.ikkeOpgivet(f, dt));
      if (m) {
        this.saetOrdre(f, { t: 'angrib', maal: m.id, selv: true, derefter: kortOrdre(o) });
        return;
      }
    }
    const fri = this.kanBetraede(f, o.kol, o.raek);
    const ramt = (k: number, r: number) => Math.max(Math.abs(k - o.kol), Math.abs(r - o.raek)) <= (fri ? 0 : 1);
    if (f.sti.length === 0 && ramt(Math.floor(f.x), Math.floor(f.y)) && !this.iGennemgang(f, e)) {
      this.centrer(f, dt);
      if (Math.abs(f.x - Math.floor(f.x) - 0.5) < 0.01 && Math.abs(f.y - Math.floor(f.y) - 0.5) < 0.01) f.ordre = { t: 'hvil' };
      return;
    }
    const svar = this.gaaMod(f, e, dt, ramt, o.kol + 0.5, o.raek + 0.5, !!e.angreb);
    if (svar === 'umulig') {
      const hop = this.findHop(f, e, o.kol + 0.5, o.raek + 0.5, kortOrdre(o));
      if (hop) this.hopOrdre(f, hop);
      else f.ordre = { t: 'hvil' };
    }
    else if (typeof svar === 'object') {
      if (e.angreb) this.saetOrdre(f, { t: 'angrib', maal: svar.id, derefter: kortOrdre(o) });
      else f.ordre = { t: 'hvil' };
    }
  }

  private angribTrin(f: Figur, o: Extract<Ordre, { t: 'angrib' }>, e: Egenskaber, dt: number): void {
    const m = this.indeks.get(o.maal);
    const a = e.angreb;
    if (!m || m.liv <= 0 || !a) {
      this.saetOrdre(f, o.derefter ?? { t: 'hvil' });
      return;
    }
    // Går man mod en bygning, og kommer der en fjende tæt på, slås man med den først.
    if (m.slags === 'bygning') {
      const naer = this.findFjende(f, 2.5, false, this.ikkeOpgivet(f, dt));
      if (naer) {
        this.saetOrdre(f, { t: 'angrib', maal: naer.id, selv: true, derefter: kortOrdre(o) });
        return;
      }
    }
    const raekkevidde = a.raekkevidde + (m.slags === 'figur' ? 0.5 : 0);
    // En klatrer oppe på en mur klatrer ned, og ingen står i en port og slås eller skyder.
    if (this.afstand(f, m) <= raekkevidde && !this.iGennemgang(f, e)) {
      f.sti = [];
      if (f.pause <= 0 && e.loefter && m.slags === 'figur' && f.ur.baerer === undefined && this.kanLoeftes(m)) {
        f.pause = a.pause;
        this.grib(f, m, e.loefter.afstand);
        return;
      }
      if (f.pause <= 0) {
        this.ram(f.hold, m, a, a.skade * this.t.styrke[f.hold].skade);
        this.haendelse({ t: 'slag', fra: f.id, til: m.id });
        f.pause = a.pause;
        // Jordhajen har slugt sin fjende og er væk.
        if (e.engangs) f.liv = 0;
      }
      return;
    }
    // En figur flytter sig, så stien til den søges igen hvert sekund.
    if (m.slags === 'figur' && f.stiUr <= 0) f.sti = [];
    const ramt = (k: number, r: number) => this.afstand({ x: k + 0.5, y: r + 0.5 }, m) <= raekkevidde;
    const mx = m.slags === 'figur' ? m.x : m.kol + m.s / 2;
    const my = m.slags === 'figur' ? m.y : m.raek + m.s / 2;
    const svar = this.gaaMod(f, e, dt, ramt, mx, my, true, raekkevidde, o.selv ? MAKS_SOEG_SELV : undefined);
    if (svar === 'umulig') {
      // Har spilleren peget på målet, og er der en trampolin, hoppes der over.
      const hop = o.selv ? null : this.findHop(f, e, mx, my, kortOrdre(o));
      if (hop) return this.hopOrdre(f, hop);
      // Målet kan ikke nås (fx en fjende på en ø). Lad netop det mål være et stykke tid.
      this.saetOrdre(f, o.derefter ?? { t: 'hvil' });
      f.ur[OPGIVET + m.id] = OPGIV_TID;
    }
    else if (typeof svar === 'object' && svar.id !== m.id) this.saetOrdre(f, { t: 'angrib', maal: svar.id, derefter: kortOrdre(o) });
  }

  private samlTrin(f: Figur, o: Extract<Ordre, { t: 'saml' }>, e: Egenskaber, dt: number): void {
    const s = e.samler;
    if (!s) return void (f.ordre = { t: 'hvil' });
    const regler = TERRAEN_REGLER[this.kort.hent(o.kol, o.raek)];
    if (!regler.ressource) {
      // Ternet er tomt. Find et nyt af samme slags tæt på, ellers bær lasten hjem.
      const slags = f.last?.ressource ?? (f.ur.samler === 1 ? 'guld' : 'trae');
      const nyt = this.findRessource(slags, o.kol + 0.5, o.raek + 0.5, 10) ?? this.findRessource(slags, f.x, f.y, 25);
      if (nyt) this.saetOrdre(f, { t: 'saml', kol: nyt[0], raek: nyt[1], tid: 0 });
      else if (f.last) this.saetOrdre(f, { t: 'aflever', kol: o.kol, raek: o.raek });
      else f.ordre = { t: 'hvil' };
      return;
    }
    f.ur.samler = regler.ressource === 'guld' ? 1 : 0;
    if (f.last && f.last.ressource !== regler.ressource) f.last = undefined;
    if (f.last && f.last.maengde >= s.baerer) {
      this.saetOrdre(f, { t: 'aflever', kol: o.kol, raek: o.raek });
      return;
    }
    if (f.sti.length === 0 && afstandTilFelt(f.x, f.y, o.kol, o.raek, 1) <= VED) {
      o.tid += dt;
      if (o.tid >= s.tid) {
        o.tid = 0;
        const i = o.raek * this.kort.stoerrelse + o.kol;
        const tag = Math.min(s.baerer - (f.last?.maengde ?? 0), this.rest(o.kol, o.raek));
        this.t.rest[i] = this.rest(o.kol, o.raek) - tag;
        f.last = { ressource: regler.ressource, maengde: (f.last?.maengde ?? 0) + tag };
        if (this.t.rest[i] <= 0) {
          delete this.t.rest[i];
          this.kort.saet(o.kol, o.raek, 'graes');
          this.omr = undefined;
          this.omrVand = undefined;
          this.haendelse({ t: 'tomt', kol: o.kol, raek: o.raek });
        }
      }
      return;
    }
    const ramt = (k: number, r: number) => (k !== o.kol || r !== o.raek) && afstandTilFelt(k + 0.5, r + 0.5, o.kol, o.raek, 1) <= VED;
    const svar = this.gaaMod(f, e, dt, ramt, o.kol + 0.5, o.raek + 0.5, false);
    if (svar !== 'gaar') {
      // Kan ikke komme hen til ternet: prøv et andet.
      const nyt = this.findRessource(regler.ressource, o.kol + 0.5, o.raek + 0.5, 10, (k, r) => k !== o.kol || r !== o.raek);
      if (nyt) this.saetOrdre(f, { t: 'saml', kol: nyt[0], raek: nyt[1], tid: 0 });
      else f.ordre = { t: 'hvil' };
    }
  }

  private afleverTrin(f: Figur, o: Extract<Ordre, { t: 'aflever' }>, e: Egenskaber, dt: number): void {
    if (!f.last) {
      this.saetOrdre(f, { t: 'saml', kol: o.kol, raek: o.raek, tid: 0 });
      return;
    }
    let lager: Bygning | undefined;
    let bd = Infinity;
    for (const b of this.t.bygninger) {
      if (b.hold !== f.hold || !b.faerdig || b.liv <= 0 || !this.egenskaber(b).lager) continue;
      const d = this.afstand(f, b);
      if (d < bd) {
        bd = d;
        lager = b;
      }
    }
    if (!lager) return void (f.ordre = { t: 'hvil' });
    if (bd <= VED) {
      this.giv(f.hold, { [f.last.ressource]: f.last.maengde });
      this.haendelse({ t: 'aflever', hold: f.hold, ressource: f.last.ressource, maengde: f.last.maengde });
      f.last = undefined;
      this.saetOrdre(f, { t: 'saml', kol: o.kol, raek: o.raek, tid: 0 });
      return;
    }
    const l = lager;
    const ramt = (k: number, r: number) => afstandTilFelt(k + 0.5, r + 0.5, l.kol, l.raek, l.s) <= VED;
    const svar = this.gaaMod(f, e, dt, ramt, l.kol + l.s / 2, l.raek + l.s / 2, false);
    if (svar !== 'gaar') f.ordre = { t: 'hvil' };
  }

  private bygTrin(f: Figur, o: Extract<Ordre, { t: 'byg' }>, e: Egenskaber, dt: number): void {
    const b = this.indeks.get(o.maal);
    const by = e.bygger;
    if (!b || b.slags !== 'bygning' || b.faerdig || b.liv <= 0 || !by) {
      // Færdig: er der flere fundamenter tæt ved (fx en lang mur), bygges de også.
      const naeste = by ? this.naesteFundament(f) : undefined;
      this.saetOrdre(f, naeste ? { t: 'byg', maal: naeste.id, derefter: o.derefter } : (o.derefter ?? { t: 'hvil' }));
      // Havde arbejderen ikke noget at gå tilbage til, finder den selv træ eller guld.
      if (f.ordre.t === 'hvil') this.selvSaml(f);
      return;
    }
    if (f.sti.length === 0 && this.afstand(f, b) <= VED) {
      const d = this.katalog.bygninger.get(b.navn);
      const skridt = (dt * by.fart) / Math.max(0.1, d?.byggetid ?? 1);
      b.fremdrift = Math.min(1, b.fremdrift + skridt);
      b.liv = Math.min(b.maksLiv, b.liv + skridt * b.maksLiv * 0.9);
      if (b.fremdrift >= 1) {
        b.faerdig = true;
        const aabnet = ((this.t.aabnet ??= [])[b.hold] ??= []);
        if (!aabnet.includes(b.navn)) aabnet.push(b.navn);
        this.haendelse({ t: 'bygget', id: b.id, navn: b.navn, hold: b.hold });
      }
      return;
    }
    const ramt = (k: number, r: number) => afstandTilFelt(k + 0.5, r + 0.5, b.kol, b.raek, b.s) <= VED;
    const svar = this.gaaMod(f, e, dt, ramt, b.kol + b.s / 2, b.raek + b.s / 2, false);
    if (svar !== 'gaar') this.saetOrdre(f, o.derefter ?? { t: 'hvil' });
  }

  /** Det nærmeste fundament på arbejderens hold inden for NAESTE_FUNDAMENT tern. */
  private naesteFundament(f: Figur): Bygning | undefined {
    let bedst: Bygning | undefined;
    let bd = NAESTE_FUNDAMENT;
    for (const b of this.t.bygninger) {
      if (b.hold !== f.hold || b.faerdig || b.liv <= 0) continue;
      const d = this.afstand(f, b);
      if (d <= bd) {
        bd = d;
        bedst = b;
      }
    }
    return bedst;
  }

  /** Det nærmeste tern med træ eller guld inden for en afstand, som en arbejder kan stå ved siden af. */
  findRessource(slags: Ressource, x: number, y: number, maks: number, ok?: (k: number, r: number) => boolean): Tern | null {
    let bedst: Tern | null = null;
    let bd = Infinity;
    const k0 = Math.floor(x);
    const r0 = Math.floor(y);
    for (let r = r0 - maks; r <= r0 + maks; r++) {
      for (let k = k0 - maks; k <= k0 + maks; k++) {
        if (!this.kort.indenfor(k, r) || TERRAEN_REGLER[this.kort.hent(k, r)].ressource !== slags) continue;
        if (ok && !ok(k, r)) continue;
        const d = Math.hypot(k + 0.5 - x, r + 0.5 - y);
        if (d >= bd || d > maks) continue;
        let kantFri = false;
        for (let dr = -1; dr <= 1 && !kantFri; dr++) {
          for (let dk = -1; dk <= 1 && !kantFri; dk++) {
            const nk = k + dk;
            const nr = r + dr;
            if (this.kort.indenfor(nk, nr) && TERRAEN_REGLER[this.kort.hent(nk, nr)].gaa && !this.bygningPaa(nk, nr)) kantFri = true;
          }
        }
        if (kantFri) {
          bd = d;
          bedst = [k, r];
        }
      }
    }
    return bedst;
  }

  // ---------- Trampolin ----------

  /**
   * Find en trampolin, der kan skyde figuren tættere på (mx, my), som den ikke kan gå hen til. Figuren skal kunne gå
   * hen til trampolinen, og landingsternet skal være et frit tern inden for trampolinens rækkevidde, der ligger tættere
   * på målet end figuren (så den aldrig hopper frem og tilbage). Ligger målet på land, skal landingsternet ligge i samme
   * område som målet, så figuren aldrig lander på en lille ø midt i floden og bliver stående der.
   */
  private findHop(f: Figur, e: Egenskaber, mx: number, my: number, derefter: Ordre): { ordre: Ordre; sti: Tern[] } | null {
    if (e.bevaegelse.flyver || e.bevaegelse.sejler) return null;
    const n = this.kort.stoerrelse;
    this.omr ??= omraader(n, (k, r) => TERRAEN_REGLER[this.kort.hent(k, r)].gaa);
    const maalOmr = this.omraadeVed(Math.floor(mx), Math.floor(my));
    const nu = Math.hypot(f.x - mx, f.y - my);
    const mit = this.omr.nr[Math.floor(f.y) * n + Math.floor(f.x)];
    const trampoliner = this.bygninger
      .filter((b) => b.hold === f.hold && b.faerdig && b.liv > 0 && this.egenskaber(b).trampolin)
      .map((b) => ({ b, d: Math.hypot(b.kol + b.s / 2 - f.x, b.raek + b.s / 2 - f.y) }))
      .filter((x) => x.d <= HOP_SOEG)
      .sort((a, c) => a.d - c.d)
      .slice(0, 3);
    for (const { b } of trampoliner) {
      const R = this.egenskaber(b).trampolin!.raekkevidde;
      const cx = b.kol + b.s / 2;
      const cy = b.raek + b.s / 2;
      let bedst: [number, number] | null = null;
      let point = Infinity;
      for (let r = Math.max(0, Math.floor(cy - R)); r <= Math.min(n - 1, Math.floor(cy + R)); r++) {
        for (let k = Math.max(0, Math.floor(cx - R)); k <= Math.min(n - 1, Math.floor(cx + R)); k++) {
          if (Math.hypot(k + 0.5 - cx, r + 0.5 - cy) > R || !this.kanBetraede(f, k, r)) continue;
          const d = Math.hypot(k + 0.5 - mx, r + 0.5 - my);
          if (d >= nu - 1) continue;
          if (maalOmr >= 0 && this.omr.nr[r * n + k] !== maalOmr) continue;
          if (d < point) [bedst, point] = [[k, r], d];
        }
      }
      if (!bedst) continue;
      const ved = this.vedTrampolin(b);
      // Først et hurtigt tjek: står trampolinen i figurens område? Så søges hele kortet ikke igennem forgæves.
      if (mit >= 0) {
        let ok = false;
        for (let r = b.raek - 1; r <= b.raek + b.s && !ok; r++) for (let k = b.kol - 1; k <= b.kol + b.s && !ok; k++) if (k >= 0 && r >= 0 && k < n && r < n && ved(k, r) && this.omr.nr[r * n + k] === mit) ok = true;
        if (!ok) continue;
      }
      const sti = findSti({
        n,
        start: [Math.min(n - 1, Math.max(0, Math.floor(f.x))), Math.min(n - 1, Math.max(0, Math.floor(f.y)))],
        pris: this.prisFor(f, e, false),
        maal: ved,
        skoen: (k, r) => Math.max(0, Math.hypot(k + 0.5 - cx, r + 0.5 - cy) - 1.5),
      });
      if (sti === null) continue;
      return { ordre: { t: 'hop', trampolin: b.id, kol: bedst[0], raek: bedst[1], derefter }, sti };
    }
    return null;
  }

  /** Sæt hop-ordren, og brug den sti til trampolinen, der allerede er fundet. */
  private hopOrdre(f: Figur, hop: { ordre: Ordre; sti: Tern[] }): void {
    this.saetOrdre(f, hop.ordre);
    f.sti = hop.sti;
    f.stiUr = 1;
  }

  /** Området (fra omraader) ved ternet, eller ved et af naboternene, hvis ternet selv ikke kan betrædes (fx en bygning). */
  private omraadeVed(kol: number, raek: number): number {
    const n = this.kort.stoerrelse;
    for (const [dk, dr] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      const k = kol + dk;
      const r = raek + dr;
      if (k < 0 || r < 0 || k >= n || r >= n) continue;
      const o = this.omr!.nr[r * n + k];
      if (o >= 0) return o;
    }
    return -1;
  }

  /** Ternene lige omkring trampolinen, hvor figuren står, når den hopper op. */
  private vedTrampolin(b: Bygning): (k: number, r: number) => boolean {
    return (k, r) => k >= b.kol - 1 && k <= b.kol + b.s && r >= b.raek - 1 && r <= b.raek + b.s && !(k >= b.kol && k < b.kol + b.s && r >= b.raek && r < b.raek + b.s);
  }

  private hopTrin(f: Figur, o: Extract<Ordre, { t: 'hop' }>, e: Egenskaber, dt: number): void {
    if (o.tid === undefined) {
      // På vej hen til trampolinen.
      const b = this.indeks.get(o.trampolin);
      if (!b || b.slags !== 'bygning' || b.liv <= 0 || !b.faerdig) return this.saetOrdre(f, { t: 'hvil' });
      const ved = this.vedTrampolin(b);
      if (f.sti.length === 0 && ved(Math.floor(f.x), Math.floor(f.y))) {
        o.fra = [f.x, f.y];
        o.midt = [b.kol + b.s / 2, b.raek + b.s / 2];
        o.tid = 0;
        f.ur.hoejde = 0;
        this.haendelse({ t: 'hop', id: f.id, trampolin: b.id });
        return;
      }
      const svar = this.gaaMod(f, e, dt, ved, b.kol + b.s / 2, b.raek + b.s / 2, false);
      if (svar !== 'gaar') this.saetOrdre(f, { t: 'hvil' });
      return;
    }
    // I luften: først op på trampolinen, så i en stor bue hen til landingsternet.
    o.tid += dt;
    const [fx, fy] = o.fra!;
    const [cx, cy] = o.midt!;
    const lx = o.kol + 0.5;
    const ly = o.raek + 0.5;
    if (o.tid < HOP_OP) {
      const p = o.tid / HOP_OP;
      f.x = fx + (cx - fx) * p;
      f.y = fy + (cy - fy) * p;
      f.ur.hoejde = 0.6 * Math.sin(Math.PI * p);
      return;
    }
    const varighed = HOP_LUFT + Math.hypot(lx - cx, ly - cy) * 0.08;
    const p = Math.min(1, (o.tid - HOP_OP) / varighed);
    f.x = cx + (lx - cx) * p;
    f.y = cy + (ly - cy) * p;
    f.ur.hoejde = 4 * p * (1 - p) * Math.max(2, Math.hypot(lx - cx, ly - cy) * 0.45);
    if (p < 1) return;
    // Landet. Er der kommet en bygning på ternet imens, går den ud til det nærmeste frie tern.
    delete f.ur.hoejde;
    if (!this.kanBetraede(f, o.kol, o.raek)) {
      const fri = udgangsTern(o.kol, o.raek, 1, this.kort.stoerrelse, this.omr ?? omraader(this.kort.stoerrelse, (k, r) => TERRAEN_REGLER[this.kort.hent(k, r)].gaa), (k, r) => this.kanBetraede(f, k, r));
      if (fri) [f.x, f.y] = [fri[0] + 0.5, fri[1] + 0.5];
    }
    this.saetOrdre(f, o.derefter);
  }

  // ---------- Bevægelse ----------

  /** Kan figuren stå på ternet nu (uden at vælte noget)? */
  kanBetraede(f: Figur | string, kol: number, raek: number): boolean {
    if (!this.kort.indenfor(kol, raek)) return false;
    // En klatrer går hen over mure og huse, men står aldrig stille på dem.
    const bev = this.egenskaber(f).bevaegelse;
    if (bev.flyver) return true;
    return this.kanFaerdes(bev, this.kort.hent(kol, raek)) && !this.bygningPaa(kol, raek);
  }

  /** Kan figuren færdes på denne slags terræn? Skibe kun på vandet, alle andre (ikke flyvere) kun hvor man kan gå. */
  private kanFaerdes(bev: Bevaegelse, t: Terraen): boolean {
    return bev.sejler ? kanSejle(t) : TERRAEN_REGLER[t].gaa;
  }

  /** De sammenhængende områder, figuren kan færdes i: på land, eller på vandet for skibe. */
  private omraaderFor(bev: Bevaegelse): { nr: Int32Array; stoerrelse: number[] } {
    const n = this.kort.stoerrelse;
    if (bev.sejler) return (this.omrVand ??= omraader(n, (k, r) => kanSejle(this.kort.hent(k, r))));
    return (this.omr ??= omraader(n, (k, r) => TERRAEN_REGLER[this.kort.hent(k, r)].gaa));
  }

  /** Prisen for figuren at træde ind på et tern. Med gennem kan den gå gennem fjendens bygninger, som så skal væltes. */
  private prisFor(f: Figur, e: Egenskaber, gennem: boolean): (k: number, r: number) => number {
    if (e.bevaegelse.flyver) return () => 1;
    return (k, r) => {
      if (!this.kanFaerdes(e.bevaegelse, this.kort.hent(k, r))) return Infinity;
      const b = this.bygningPaa(k, r);
      if (!b || this.gennemgang(f, e, b)) return 1;
      return gennem && fjendtlige(f.hold, b.hold) && b.maksLiv > 0 ? GENNEM_PRIS : Infinity;
    };
  }

  /**
   * Gå et trin mod et mål. Svarer 'gaar', 'umulig' (der er ingen vej), eller den fjendebygning, der står i vejen
   * (kun med gennem), og som skal væltes først.
   */
  private gaaMod(f: Figur, e: Egenskaber, dt: number, maal: (k: number, r: number) => boolean, mx: number, my: number, gennem: boolean, raekkevidde = 0, maksSoeg?: number): 'gaar' | 'umulig' | Bygning {
    // En klatrer, eller en der går gennem en port, skal ende ved siden af bygningen, ikke inde i den.
    const ramt = e.bevaegelse.flyver ? maal : (k: number, r: number) => {
      const b = this.bygningPaa(k, r);
      return maal(k, r) && !(b && this.gennemgang(f, e, b));
    };
    if (f.sti.length === 0) {
      if (f.stiUr > 0) {
        this.centrer(f, dt);
        return 'gaar';
      }
      const n = this.kort.stoerrelse;
      if (!e.bevaegelse.flyver && !this.kanNaaOmraade(f, ramt, mx, my, raekkevidde + 3)) {
        f.stiUr = 1;
        return 'umulig';
      }
      const sti = findSti({
        n,
        start: [Math.min(n - 1, Math.max(0, Math.floor(f.x))), Math.min(n - 1, Math.max(0, Math.floor(f.y)))],
        pris: this.prisFor(f, e, gennem),
        maal: ramt,
        skoen: (k, r) => Math.max(0, Math.hypot(k + 0.5 - mx, r + 0.5 - my) - raekkevidde - 1.5),
        maksSoeg,
      });
      f.stiUr = 1;
      if (sti === null) return 'umulig';
      if (sti.length === 0) {
        this.centrer(f, dt);
        return 'gaar';
      }
      f.sti = sti;
    }
    let rest = this.fart(f) * dt;
    while (rest > 0 && f.sti.length > 0) {
      const [k, r] = f.sti[0];
      if (!e.bevaegelse.flyver) {
        const b = this.bygningPaa(k, r);
        if (b && !this.gennemgang(f, e, b)) {
          f.sti = [];
          if (gennem && fjendtlige(f.hold, b.hold) && b.maksLiv > 0) return b;
          return 'gaar'; // der er kommet en bygning i vejen: søg en ny vej
        }
        if (!this.kanFaerdes(e.bevaegelse, this.kort.hent(k, r))) {
          f.sti = [];
          return 'gaar';
        }
      }
      const dx = k + 0.5 - f.x;
      const dy = r + 0.5 - f.y;
      const d = Math.hypot(dx, dy);
      if (d <= rest) {
        f.x = k + 0.5;
        f.y = r + 0.5;
        rest -= d;
        f.sti.shift();
      } else {
        f.x += (dx / d) * rest;
        f.y += (dy / d) * rest;
        rest = 0;
      }
    }
    return 'gaar';
  }

  /**
   * Et hurtigt tjek før stisøgningen: ligger et af mål-ternene i det område, figuren går i?
   * Er målet på en ø eller bag bjerge, skal hele kortet ikke søges igennem for at finde ud af det.
   */
  private kanNaaOmraade(f: Figur, ramt: (k: number, r: number) => boolean, mx: number, my: number, radius: number): boolean {
    const n = this.kort.stoerrelse;
    const omr = this.omraaderFor(this.egenskaber(f).bevaegelse);
    const mit = omr.nr[Math.floor(f.y) * n + Math.floor(f.x)];
    if (mit === undefined || mit < 0) return true; // står et mærkeligt sted: lad stisøgningen afgøre det
    const r0 = Math.max(0, Math.floor(my - radius));
    const r1 = Math.min(n - 1, Math.floor(my + radius));
    const k0 = Math.max(0, Math.floor(mx - radius));
    const k1 = Math.min(n - 1, Math.floor(mx + radius));
    for (let r = r0; r <= r1; r++) for (let k = k0; k <= k1; k++) if (omr.nr[r * n + k] === mit && ramt(k, r)) return true;
    return false;
  }

  /** Gå det sidste stykke ind til midten af ternet. */
  private centrer(f: Figur, dt: number): void {
    const cx = Math.floor(f.x) + 0.5;
    const cy = Math.floor(f.y) + 0.5;
    const d = Math.hypot(cx - f.x, cy - f.y);
    const s = this.fart(f) * dt;
    if (d <= s) [f.x, f.y] = [cx, cy];
    else [f.x, f.y] = [f.x + ((cx - f.x) / d) * s, f.y + ((cy - f.y) / d) * s];
  }

  private fart(f: Figur): number {
    const d = this.katalog.figurer.get(f.navn);
    const frossen = (f.ur.frossen ?? 0) > 0;
    return frossen ? 0 : (d?.fart ?? 1);
  }

  /** Fjern væltede bygninger og figurer, der er sagt puf. */
  private ryd(): void {
    const n = this.kort.stoerrelse;
    this.t.figurer = this.t.figurer.filter((f) => {
      if (f.liv > 0) return true;
      this.indeks.delete(f.id);
      this.haendelse({ t: 'puf', id: f.id, navn: f.navn, hold: f.hold, x: f.x, y: f.y });
      return false;
    });
    this.t.bygninger = this.t.bygninger.filter((b) => {
      if (b.liv > 0 || b.maksLiv === 0) return true;
      this.indeks.delete(b.id);
      for (let r = b.raek; r < b.raek + b.s; r++) for (let k = b.kol; k < b.kol + b.s; k++) if (this.optaget[r * n + k] === b.id) this.optaget[r * n + k] = 0;
      this.haendelse({ t: 'vaeltet', id: b.id, navn: b.navn, hold: b.hold, kol: b.kol, raek: b.raek });
      return false;
    });
  }

  // ---------- Gem og indlæs ----------

  /** Hele spillet som JSON. Ting gemmes ved navn, terrænet også. */
  gem(): string {
    const n = this.kort.stoerrelse;
    let terraen = '';
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) terraen += String.fromCharCode(97 + TERRAEN.indexOf(this.kort.hent(k, r)));
    return JSON.stringify({
      version: GEM_VERSION,
      banetype: this.bane.banetype,
      landskab: this.bane.landskab,
      tal: this.bane.tal,
      stoerrelse: n,
      terraenNavne: TERRAEN,
      terraen,
      t: this.t,
    });
  }

  /**
   * Indlæs et gemt spil. Ting, som ikke findes mere, springes over, så gamle gemte spil overlever nyt indhold.
   * Er det gemte ødelagt, fås null.
   */
  static indlaes(json: string, katalog: Katalog): Verden | null {
    try {
      const g = JSON.parse(json) as GemtSpil;
      if (g.version !== GEM_VERSION || !katalog.banetyper.has(g.banetype)) return null;
      const n = g.stoerrelse;
      if (typeof g.terraen !== 'string' || g.terraen.length !== n * n) return null;
      const kort = new Kort(n);
      for (let i = 0; i < n * n; i++) {
        const navn = g.terraenNavne[g.terraen.charCodeAt(i) - 97] as Terraen | undefined;
        if (navn && (TERRAEN as readonly string[]).includes(navn)) kort.saet(i % n, Math.floor(i / n), navn);
      }
      const t = g.t;
      if (!Array.isArray(t.bygninger) || !Array.isArray(t.figurer) || !Array.isArray(t.ressourcer) || !Array.isArray(t.styrke)) return null;
      if (t.ressourcer.length !== 3 || t.styrke.length !== 3 || typeof t.rest !== 'object' || t.rest === null) return null;
      t.bygninger = t.bygninger.filter((b) => {
        const d = katalog.bygninger.get(b.navn);
        if (!d) return false;
        b.s = d.stoerrelse;
        b.koe = b.koe.filter((k) => katalog.figurer.has(k.figur));
        return b.kol >= 0 && b.raek >= 0 && b.kol + b.s <= n && b.raek + b.s <= n;
      });
      t.figurer = t.figurer.filter((f) => katalog.figurer.has(f.navn) && f.x >= 0 && f.y >= 0 && f.x < n && f.y < n);
      // To bygninger må ikke stå oven i hinanden (fx hvis en bygning er blevet større).
      const brugt = new Set<number>();
      t.bygninger = t.bygninger.filter((b) => {
        const tern: number[] = [];
        for (let r = b.raek; r < b.raek + b.s; r++) for (let k = b.kol; k < b.kol + b.s; k++) tern.push(r * n + k);
        if (tern.some((i) => brugt.has(i))) return false;
        for (const i of tern) brugt.add(i);
        return true;
      });
      return new Verden(katalog, { kort, banetype: g.banetype, landskab: g.landskab, tal: g.tal ?? {} }, {}, t);
    } catch {
      return null;
    }
  }
}

export const GEM_VERSION = 1;

interface GemtSpil {
  version: number;
  banetype: string;
  landskab: string;
  tal: Record<string, number>;
  stoerrelse: number;
  terraenNavne: string[];
  terraen: string;
  t: Tilstand;
}

/** En ordre at vende tilbage til, uden for mange led (så en lang kæde af "derefter" ikke vokser). */
function kortOrdre(o: Ordre, dybde = 3): Ordre {
  if (o.t !== 'angrib' && o.t !== 'byg') return { ...o };
  if (!o.derefter || dybde <= 1) return { ...o, derefter: undefined };
  return { ...o, derefter: kortOrdre(o.derefter, dybde - 1) };
}

/** Et tal fra banen inden for grænser. Mangler det, bruges standarden. */
function klem(x: number | undefined, min: number, maks: number, standard: number): number {
  if (x === undefined || !Number.isFinite(x)) return standard;
  return Math.round(Math.max(min, Math.min(maks, x)));
}

/**
 * Går en figur selv efter fjendens bygninger? Ikke hvis den næsten intet gør ved dem (fx ørnen),
 * for så står den bare og bliver skudt. Barnet kan stadig sende den mod en bygning.
 */
export function angriberBygninger(e: Egenskaber): boolean {
  return (e.angreb?.modBygning ?? 1) >= 0.5;
}
