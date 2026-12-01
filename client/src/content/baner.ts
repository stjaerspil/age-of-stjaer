/**
 * De indbyggede baner i client/levels (Tiled-JSON). De findes automatisk ved filnavn.
 * Ligger uden for core, fordi den bruger Vites import.meta.glob.
 */
const filer = import.meta.glob<unknown>('../../levels/*.json', { eager: true, import: 'default' });

/** Banerne ved navn (filnavnet uden .json), sorteret. */
export const INDBYGGEDE_BANER: Record<string, unknown> = Object.fromEntries(
  Object.entries(filer)
    .map(([sti, json]) => [sti.split('/').at(-1)!.replace(/\.json$/, ''), json] as const)
    .sort(([a], [b]) => a.localeCompare(b)),
);
