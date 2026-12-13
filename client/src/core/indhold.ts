/**
 * Typerne for spillets indhold: bygninger, figurer, evner, landskaber og banetyper.
 * Selve indholdet ligger i client/src/content, en mappe pr. ting, og findes automatisk.
 * Kernen kender kun typerne og får indholdet udefra som et Katalog, så den kan testes uden browser.
 */
import type { Terraen } from './kort';
import type { Ressource } from './terraen';
import type { Bane, Fejl } from './bane';
import type { Bygning, Figur, Verden } from './verden';

/** 0 er spilleren. 1 og 2 er fjender, som er på hold mod spilleren, ikke mod hinanden. */
export type Hold = 0 | 1 | 2;
export const SPILLER: Hold = 0;
export const fjendtlige = (a: Hold, b: Hold): boolean => (a === 0) !== (b === 0);

export type Pris = Record<Ressource, number>;

/** En evnes tal, fx { skade: 12, pause: 0.8 }. */
export type EvneTal = Record<string, unknown>;
/** Evnerne på en bygning eller figur, ved navn: { slaar: { skade: 12, pause: 0.8 } }. */
export type Evner = Record<string, EvneTal>;

export interface BygningsData {
  navn: string;
  /** 1 eller 2: bygningen fylder 1x1 eller 2x2 tern. */
  stoerrelse: 1 | 2;
  /** Liv, når den er færdig. 0 betyder, at den ikke kan væltes (fx en fjendeport). */
  liv: number;
  pris: Pris;
  /** Sekunder, det tager én arbejder at bygge den. */
  byggetid: number;
  /** De tern, den må stå på. Standard er græs. */
  staarPaa?: Terraen[];
  /** Kan barnet bygge den? Borgen og fjendens ting kan ikke. */
  kanBygges: boolean;
  /** Trappen i byggemenuen (core/trappe.ts): bygningen åbner, når denne nøglebygning har stået færdig. Mangler den, er den åben fra start. */
  kraever?: string;
  /** Man har kun brug for én: den forsvinder fra byggemenuen, så længe man har den. */
  kunEn?: boolean;
  /** Bygges ved at trække en linje med fingeren (mur, voldgrav). Kun 1x1. */
  traekkes?: boolean;
  /** Skal ligge lige ved vandet (havnen), så skibene kan komme ud. */
  vedVand?: boolean;
  /** Må kun stå på spillerens hold eller kun på fjendens i en bane. Mangler den, må den stå på begge. */
  kunHold?: 'spiller' | 'fjende';
  /** Lyden, når den er bygget (et navn fra ui/lyde.ts). Standard er `bygget`. */
  lyd?: string;
  evner: Evner;
}

export interface FigurData {
  navn: string;
  liv: number;
  /** Tern pr. sekund. */
  fart: number;
  pris: Pris;
  /** Sekunder, det tager at lave figuren. */
  traeningstid: number;
  /** Hvor mange tern væk den ser fjender. Standard 6. */
  syn?: number;
  /** Hvor meget større end en almindelig figur den er tegnet, så den kan rammes med fingeren overalt. Standard 1. */
  stoerrelse?: number;
  /** Lyden, når figuren er lavet (et navn fra ui/lyde.ts), fx `broel`. Standard er `klar`. */
  lyd?: string;
  evner: Evner;
}

export type TingData = BygningsData | FigurData;
export const erBygningsData = (d: TingData): d is BygningsData => 'byggetid' in d;

export interface Angreb {
  skade: number;
  /** Tern fra kant til kant. Nærkamp er 1. */
  raekkevidde: number;
  /** Sekunder mellem to slag eller skud. */
  pause: number;
  /** Skaden ganges med dette mod bygninger. */
  modBygning: number;
  /** Rammer også alle fjendens figurer inden for så mange tern af målet (kanonkugle, katapultsten). */
  omraade?: number;
}

/** En bygning, der kan opgraderes: til højst `niveauer` (niveau 1 er den nye bygning). */
export interface Opgradering {
  niveauer: number;
  pris: Pris;
  /** Samme pris for hvert niveau. Ellers ganges prisen med det niveau, man går fra. */
  fast: boolean;
  /** Opgraderingen ændrer kun udseendet (kanontårnets ildkugler fra version 1), ikke liv, skade og rækkevidde. */
  kunUdseende: boolean;
}

/** Så meget mere liv, skade og rækkevidde giver hvert niveau over det første (fra version 1). */
export const NIVEAU = { liv: 0.6, skade: 0.4, raekkevidde: 0.1 };
export const niveauFaktor = (niveau: number, hvad: keyof typeof NIVEAU): number => 1 + NIVEAU[hvad] * (niveau - 1);

/** Hvor en figur kan færdes. */
export interface Bevaegelse {
  /** Flyver over alt: terræn, mure og huse. */
  flyver: boolean;
  /** Klatrer over mure og huse, men ikke over vand og bjerge (aben). */
  klatrer?: boolean;
  /** Sejler kun på vandet (hangarskibet). */
  sejler?: boolean;
}

/**
 * En evne er en byggeklods, som bygninger og figurer sættes sammen af.
 * Kernen spørger evnerne om tal (angreb, husly, ...), og kalder trin() hvert trin for evner med egen opførsel.
 */
export interface Evne {
  navn: string;
  /** Tjek tallene fra en bygning eller figur. Giver en kort fejl til udviklere, eller null. */
  tjek(tal: EvneTal): string | null;
  /** Gælder evnen kun bygninger eller kun figurer? */
  kun?: 'bygning' | 'figur';
  angreb?(tal: EvneTal): Angreb;
  bevaegelse?: Partial<Bevaegelse>;
  /** Pladser til figurer. */
  husly?(tal: EvneTal): number;
  /** Arbejdere afleverer træ og guld her. */
  lager?: boolean;
  /** Holdets hjerte: vælter alle hjerter, har holdet tabt. */
  hjerte?: boolean;
  /** Kan ikke rammes og ses ikke som mål (jordhajen under jorden). */
  usaarlig?: boolean;
  /** Er væk efter sit første slag (jordhajen sluger én fjende). */
  engangs?: boolean;
  /** Kan laves om til en port (mur) eller en vindebro (voldgrav), som kun egne figurer kan gå igennem. */
  port?: boolean;
  /** Griber en fjende på jorden og smider den `afstand` tern væk fra holdets borg (ørnen). */
  loefter?(tal: EvneTal): { afstand: number };
  samler?(tal: EvneTal): { baerer: number; tid: number };
  bygger?(tal: EvneTal): { fart: number };
  /** Navnene på de figurer, bygningen laver. */
  laver?(tal: EvneTal): string[];
  /** Den boss, bygningen sender med den sidste bølge (fx kæmpetrolden). */
  boss?(tal: EvneTal): string;
  /** Et marked: giv så meget af det ene for at få så meget af det andet. */
  marked?(tal: EvneTal): { give: number; faa: number };
  /** En trampolin: skyder egne figurer op til `raekkevidde` tern væk, hen over mure og vand. */
  trampolin?(tal: EvneTal): { raekkevidde: number };
  /** Kan opgraderes op til `niveauer`. Prisen ganges med niveauet, man går fra, medmindre den er `fast`. */
  opgraderes?(tal: EvneTal): Opgradering;
  /** Egen opførsel hvert trin. */
  trin?(v: Verden, ting: Bygning | Figur, tal: EvneTal, dt: number): void;
}

export interface Landskab {
  navn: string;
  /** Det terræn, der hører til landskabet. Banen må ikke bruge andet. */
  terraen: Terraen[];
  /** Landskabet låner de tegninger, det ikke selv har, fra dette landskab (fx bygger sneen på skoven). */
  grundlag?: string;
  /** Farverne på kortets kant (græsstrimlen foran og til højre) og bag kortet, fx "#84c853". */
  farver?: { kant: [string, string]; baggrund: string };
}

export type Resultat = 'igang' | 'vundet' | 'tabt';
export type Svaerhed = 'let' | 'normal' | 'svaer';

/** En banetype (vælt borgen, hold stand, sandkasse) står for fjendens plan og for, hvornår man vinder. */
export interface Banetype {
  navn: string;
  /** Krav til banen ud over de fælles. */
  valider(bane: Bane, katalog: Katalog): Fejl[];
  /** Kaldes én gang, når spillet starter (ikke når et gemt spil indlæses). */
  start(v: Verden): void;
  trin(v: Verden, dt: number): void;
  resultat(v: Verden): Resultat;
}

export interface Indhold {
  bygninger: BygningsData[];
  figurer: FigurData[];
  evner: Evne[];
  landskaber: Landskab[];
  banetyper: Banetype[];
}

/** Det, kernen ved om en ting, regnet ud fra dens evner. */
export interface Egenskaber {
  angreb?: Angreb;
  bevaegelse: Bevaegelse;
  husly: number;
  lager: boolean;
  hjerte: boolean;
  usaarlig?: boolean;
  engangs?: boolean;
  loefter?: { afstand: number };
  port?: boolean;
  samler?: { baerer: number; tid: number };
  bygger?: { fart: number };
  laver: string[];
  /** Bossen, bygningen sender med den sidste bølge. */
  boss?: string;
  /** Et marked, hvor træ og guld kan byttes. */
  marked?: { give: number; faa: number };
  /** En trampolin, der skyder egne figurer hen over mure og vand. */
  trampolin?: { raekkevidde: number };
  /** Kan opgraderes (tårne, mure, kanontårnet). */
  opgraderes?: Opgradering;
  /** Evner med egen opførsel. */
  medTrin: { evne: Evne; tal: EvneTal }[];
}

/** Alt indhold, slået op ved navn. */
export class Katalog {
  readonly bygninger = new Map<string, BygningsData>();
  readonly figurer = new Map<string, FigurData>();
  readonly evner = new Map<string, Evne>();
  readonly landskaber = new Map<string, Landskab>();
  readonly banetyper = new Map<string, Banetype>();
  private readonly cache = new Map<string, Egenskaber>();

  constructor(indhold: Indhold) {
    const ind = <T extends { navn: string }>(m: Map<string, T>, liste: T[], slags: string) => {
      for (const x of liste) {
        if (m.has(x.navn)) throw new Error(`To ${slags} hedder "${x.navn}"`);
        m.set(x.navn, x);
      }
    };
    ind(this.bygninger, indhold.bygninger, 'bygninger');
    ind(this.figurer, indhold.figurer, 'figurer');
    ind(this.evner, indhold.evner, 'evner');
    ind(this.landskaber, indhold.landskaber, 'landskaber');
    ind(this.banetyper, indhold.banetyper, 'banetyper');
    for (const n of this.bygninger.keys()) if (this.figurer.has(n)) throw new Error(`"${n}" er både bygning og figur`);
  }

  ting(navn: string): TingData | undefined {
    return this.bygninger.get(navn) ?? this.figurer.get(navn);
  }

  /** Landskabet og dem, det låner tegninger fra (grundlag), i den rækkefølge, de skal prøves. */
  landskabKaede(navn: string): string[] {
    const ud: string[] = [];
    for (let l = this.landskaber.get(navn); l && !ud.includes(l.navn); l = l.grundlag ? this.landskaber.get(l.grundlag) : undefined) ud.push(l.navn);
    return ud;
  }

  /** Egenskaberne for en bygning eller figur. Ukendte evner springes over (fanges af indholdstesten). */
  egenskaber(navn: string): Egenskaber {
    const gemt = this.cache.get(navn);
    if (gemt) return gemt;
    const data = this.ting(navn);
    if (!data) throw new Error(`Ukendt ting: "${navn}"`);
    const e: Egenskaber = { bevaegelse: { flyver: false }, husly: 0, lager: false, hjerte: false, laver: [], medTrin: [] };
    for (const [evneNavn, tal] of Object.entries(data.evner)) {
      const evne = this.evner.get(evneNavn);
      if (!evne) continue;
      if (evne.angreb) e.angreb = evne.angreb(tal);
      if (evne.bevaegelse) e.bevaegelse = { ...e.bevaegelse, ...evne.bevaegelse };
      if (evne.husly) e.husly += evne.husly(tal);
      if (evne.lager) e.lager = true;
      if (evne.hjerte) e.hjerte = true;
      if (evne.usaarlig) e.usaarlig = true;
      if (evne.engangs) e.engangs = true;
      if (evne.loefter) e.loefter = evne.loefter(tal);
      if (evne.port) e.port = true;
      if (evne.samler) e.samler = evne.samler(tal);
      if (evne.bygger) e.bygger = evne.bygger(tal);
      if (evne.laver) e.laver.push(...evne.laver(tal));
      if (evne.boss) e.boss = evne.boss(tal);
      if (evne.marked) e.marked = evne.marked(tal);
      if (evne.trampolin) e.trampolin = evne.trampolin(tal);
      if (evne.opgraderes) e.opgraderes = evne.opgraderes(tal);
      if (evne.trin) e.medTrin.push({ evne, tal });
    }
    this.cache.set(navn, e);
    return e;
  }
}

/** Hjælp til evnernes tjek(): de navngivne felter skal være tal i et interval. Et felt med "valgfri" må mangle. */
export function tjekTal(tal: EvneTal, felter: Record<string, [number, number] | [number, number, 'valgfri']>): string | null {
  for (const [felt, [min, maks, valgfri]] of Object.entries(felter)) {
    const v = tal[felt];
    if (v === undefined && valgfri) continue;
    if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > maks) return `${felt} skal være et tal fra ${min} til ${maks}`;
  }
  for (const felt of Object.keys(tal)) if (!(felt in felter)) return `ukendt felt: ${felt}`;
  return null;
}

/** Hent et tal, som tjek() allerede har godkendt, med en standardværdi. */
export const tal = (t: EvneTal, felt: string, standard = 0): number => (typeof t[felt] === 'number' ? (t[felt] as number) : standard);
