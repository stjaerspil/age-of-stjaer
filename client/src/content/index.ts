/**
 * Alt indhold findes automatisk: ligger der en mappe med index.ts under bygninger/, figurer/, evner/,
 * landskaber/ eller banetyper/, er tingen med i spillet, uden at andre filer rettes.
 * Mappens navn skal være tingens navn (det tjekker indholdstesten).
 */
import { Katalog, type Banetype, type Indhold, type BygningsData, type Evne, type FigurData, type Landskab } from '../core/indhold';

type Moduler<T> = Record<string, { default: T }>;

const bygninger = import.meta.glob<{ default: BygningsData }>('./bygninger/*/index.ts', { eager: true });
const figurer = import.meta.glob<{ default: FigurData }>('./figurer/*/index.ts', { eager: true });
const evner = import.meta.glob<{ default: Evne }>('./evner/*/index.ts', { eager: true });
const landskaber = import.meta.glob<{ default: Landskab }>('./landskaber/*/index.ts', { eager: true });
const banetyper = import.meta.glob<{ default: Banetype }>('./banetyper/*/index.ts', { eager: true });

/** Mappenavn og indhold, sorteret efter mappenavn, så rækkefølgen altid er den samme. */
export function mapper<T>(m: Moduler<T>): { mappe: string; ting: T }[] {
  return Object.entries(m)
    .map(([sti, mod]) => ({ mappe: sti.split('/').at(-2)!, ting: mod.default }))
    .sort((a, b) => a.mappe.localeCompare(b.mappe));
}

export const MAPPER = { bygninger, figurer, evner, landskaber, banetyper };

/** Alt indhold som lister. */
export const INDHOLD: Indhold = {
  bygninger: mapper(bygninger).map((x) => x.ting),
  figurer: mapper(figurer).map((x) => x.ting),
  evner: mapper(evner).map((x) => x.ting),
  landskaber: mapper(landskaber).map((x) => x.ting),
  banetyper: mapper(banetyper).map((x) => x.ting),
};

/** Spillets katalog over alt indhold. */
export const katalog = new Katalog(INDHOLD);
