/**
 * Børnenes egne baner fra editoren, gemt på denne iPad (localStorage pr. profil, fase 9).
 * Fase 10 gemmer dem også i portalen. Banerne er Tiled-JSON som tekst, præcis som de spilles.
 *
 * - Hver bane har sin egen nøgle ("aos:<profil>:bane-<id>"), og en liste ("egne-baner") holder rækkefølgen.
 * - Et tryk på GEM laver altid en ny bane (en rettelse gemmes som en ny bane, Martins afgørelse 30/11),
 *   undtagen når banen er præcis som den sidst gemte: så sker der ingenting.
 * - Kladden er den bane, editoren arbejder på lige nu. Den gemmes hele tiden, så intet går tabt.
 *
 * Ingen Phaser og intet DOM her.
 */
import { load, save, storageKey, type KeyValueStore } from './profil';

export interface EgenBane {
  id: string;
  /** Hvornår den blev gemt (millisekunder siden 1970). */
  tid: number;
}

const LISTE = 'egne-baner';
const KLADDE = 'kladde';
const ID = /^[a-z0-9]{1,24}$/;
const baneNoegle = (id: string) => `bane-${id}`;

/** Navnet, en egen bane har i fremskridtet (stjerner) og i spillet. */
export const egenNavn = (id: string): string => `egen-${id}`;

/** De gemte baner, nyeste først. Forkerte poster springes over. */
export function hentEgneBaner(store: KeyValueStore, spiller: string | null | undefined): EgenBane[] {
  const raa = load<unknown>(store, storageKey(spiller, LISTE), []);
  if (!Array.isArray(raa)) return [];
  return raa.filter((b): b is EgenBane => typeof b === 'object' && b !== null && typeof b.id === 'string' && ID.test(b.id) && typeof b.tid === 'number');
}

/** En gemt banes Tiled-JSON, eller null. */
export function hentEgenBane(store: KeyValueStore, spiller: string | null | undefined, id: string): string | null {
  if (!ID.test(id)) return null;
  try {
    return store.getItem(storageKey(spiller, baneNoegle(id)));
  } catch {
    return null;
  }
}

/**
 * Gem en bane som en ny bane. Giver den gemte bane (eller den sidst gemte, hvis banen er den samme),
 * eller null, hvis lageret er fuldt eller spærret.
 */
export function gemEgenBane(store: KeyValueStore, spiller: string | null | undefined, tiled: string, nu: number, tilfaeldig = Math.random): EgenBane | null {
  const liste = hentEgneBaner(store, spiller);
  const sidste = liste[0];
  if (sidste && hentEgenBane(store, spiller, sidste.id) === tiled) return sidste;
  let id: string;
  do id = (nu.toString(36) + Math.floor(tilfaeldig() * 36 ** 4).toString(36)).slice(0, 24);
  while (liste.some((b) => b.id === id));
  const ny: EgenBane = { id, tid: nu };
  try {
    store.setItem(storageKey(spiller, baneNoegle(id)), tiled);
  } catch {
    return null;
  }
  if (!save(store, storageKey(spiller, LISTE), [ny, ...liste])) {
    sletNoegle(store, storageKey(spiller, baneNoegle(id)));
    return null;
  }
  return ny;
}

export function sletEgenBane(store: KeyValueStore, spiller: string | null | undefined, id: string): void {
  const liste = hentEgneBaner(store, spiller).filter((b) => b.id !== id);
  save(store, storageKey(spiller, LISTE), liste);
  if (ID.test(id)) sletNoegle(store, storageKey(spiller, baneNoegle(id)));
}

export function hentKladde(store: KeyValueStore, spiller: string | null | undefined): string | null {
  try {
    return store.getItem(storageKey(spiller, KLADDE));
  } catch {
    return null;
  }
}

export function gemKladde(store: KeyValueStore, spiller: string | null | undefined, tiled: string): boolean {
  try {
    store.setItem(storageKey(spiller, KLADDE), tiled);
    return true;
  } catch {
    return false;
  }
}

function sletNoegle(store: KeyValueStore, noegle: string): void {
  try {
    store.removeItem(noegle);
  } catch {
    // et spærret lager: så er der heller intet at slette
  }
}
