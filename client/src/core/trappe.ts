/**
 * Trappen i byggemenuen (Martin 13/12-2026): barnet ser ikke alle bygninger fra start.
 *
 * - En bygning kan kræve en anden (`kraever` i dens egen fil): den åbner, når nøglebygningen står færdig første gang.
 *   Det, der er åbnet, bliver ved med at være åbent i resten af spillet, også når nøglebygningen væltes.
 * - Trinnet er, hvor mange nøgler der skal bygges først (1 = fra start).
 * - En bygning med `kunEn` forsvinder fra menuen, så længe holdet har én (også som fundament).
 * - Menuen viser de åbne og kun det næste trin med lås, så der altid er lidt at se frem til, men aldrig det hele.
 *
 * Trappen gælder i hvert spil for sig, så den virker ens i spillets baner, børnenes egne, de fælles og sandkassen.
 * Ingen Phaser og intet DOM her.
 */
import type { BygningsData, Hold, Katalog, Pris } from './indhold';
import type { Verden } from './verden';

/** Trinnet for en bygning: 1 fra start, 2 når dens nøgle er på trin 1 og så videre. En ring af nøgler giver 99. */
export function trin(katalog: Katalog, navn: string): number {
  let n = 1;
  let d = katalog.bygninger.get(navn);
  const set = new Set<string>([navn]);
  while (d?.kraever) {
    if (set.has(d.kraever)) return 99;
    set.add(d.kraever);
    d = katalog.bygninger.get(d.kraever);
    n++;
  }
  return n;
}

/** De bygninger, holdet har haft stående færdige i dette spil (husket i tilstanden, plus dem der står nu). */
export function harBygget(v: Verden, hold: Hold): Set<string> {
  const s = new Set<string>(v.t.aabnet?.[hold] ?? []);
  for (const b of v.bygninger) if (b.hold === hold && b.faerdig) s.add(b.navn);
  return s;
}

const kanVaelges = (d: BygningsData): boolean => d.kanBygges && d.kunHold !== 'fjende';

/** Er bygningen åbnet for holdet (dens nøgle har stået færdig)? */
export function erAabnet(v: Verden, hold: Hold, navn: string): boolean {
  const d = v.katalog.bygninger.get(navn);
  return !!d && (!d.kraever || harBygget(v, hold).has(d.kraever));
}

/** Alle de bygninger, der er åbnet for holdet (også dem, der er skjult, fordi holdet har den ene). */
export function aabnede(v: Verden, hold: Hold): string[] {
  const bygget = harBygget(v, hold);
  return [...v.katalog.bygninger.values()].filter((d) => kanVaelges(d) && (!d.kraever || bygget.has(d.kraever))).map((d) => d.navn);
}

/** Har holdet allerede den ene, det må have (færdig eller som fundament)? */
export function harDenEne(v: Verden, hold: Hold, navn: string): boolean {
  return !!v.katalog.bygninger.get(navn)?.kunEn && v.bygninger.some((b) => b.hold === hold && b.navn === navn);
}

/** Må barnet bygge den lige nu: den er åbnet, og det har ikke allerede den ene. */
export function maaBygge(v: Verden, hold: Hold, navn: string): boolean {
  const d = v.katalog.bygninger.get(navn);
  return !!d && kanVaelges(d) && erAabnet(v, hold, navn) && !harDenEne(v, hold, navn);
}

export interface MenuPunkt {
  navn: string;
  pris: Pris;
  trin: number;
  /** Vises gråt med lås: hører til det næste trin. */
  laast: boolean;
}

export interface Byggemenu {
  /** De åbne bygninger og derefter det næste trin (låst), i trappens rækkefølge. */
  punkter: MenuPunkt[];
  /** Nøglebygningen, der åbner de låste. null, når intet er låst. */
  noegle: string | null;
}

/** Byggemenuen for holdet lige nu. */
export function byggemenu(v: Verden, hold: Hold): Byggemenu {
  const bygget = harBygget(v, hold);
  const alle = [...v.katalog.bygninger.values()].filter(kanVaelges).map((d) => ({
    navn: d.navn,
    pris: d.pris,
    trin: trin(v.katalog, d.navn),
    laast: !!d.kraever && !bygget.has(d.kraever),
    kraever: d.kraever ?? null,
  }));
  const naeste = Math.min(...alle.filter((p) => p.laast).map((p) => p.trin));
  const vist = alle
    .filter((p) => (p.laast ? p.trin === naeste : !harDenEne(v, hold, p.navn)))
    // trin for trin, og i hvert trin de billige først
    .sort((a, b) => a.trin - b.trin || a.pris.trae + a.pris.guld - (b.pris.trae + b.pris.guld) || a.navn.localeCompare(b.navn));
  return {
    punkter: vist.map(({ navn, pris, trin, laast }) => ({ navn, pris, trin, laast })),
    noegle: vist.find((p) => p.laast)?.kraever ?? null,
  };
}
