/**
 * Børnenes egne baner fra editoren, gemt på denne iPad (localStorage pr. profil, fase 9).
 * Fase 10 gemmer dem også i portalen. Banerne er Tiled-JSON som tekst, præcis som de spilles.
 *
 * - Hver bane har sin egen nøgle ("stjaer:aos:<profil>:bane-<id>"), og en liste ("egne-baner") holder rækkefølgen.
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
/** Kladden er ændret, siden den sidst var en gemt bane eller en ny bane. */
const AENDRET = 'kladde-aendret';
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

/**
 * Gem kladden. Er den anderledes end før, mærkes den som ændret: så er den ikke gemt som bane endnu,
 * og den må ikke bare erstattes, når barnet retter en anden bane.
 */
export function gemKladde(store: KeyValueStore, spiller: string | null | undefined, tiled: string): boolean {
  const foer = hentKladde(store, spiller);
  try {
    store.setItem(storageKey(spiller, KLADDE), tiled);
    if (foer !== tiled) store.setItem(storageKey(spiller, AENDRET), '1');
    return true;
  } catch {
    return false;
  }
}

/** En ny kladde, der ikke er ændret endnu (en ny bane, eller en gemt bane, der skal rettes). */
export function nyKladde(store: KeyValueStore, spiller: string | null | undefined, tiled: string): boolean {
  sletNoegle(store, storageKey(spiller, AENDRET));
  try {
    store.setItem(storageKey(spiller, KLADDE), tiled);
    return true;
  } catch {
    return false;
  }
}

/** Kladden er gemt som bane (GEM): den er ikke ændret længere. */
export function kladdeGemt(store: KeyValueStore, spiller: string | null | undefined): void {
  sletNoegle(store, storageKey(spiller, AENDRET));
}

/**
 * Før kladden erstattes af en anden bane: er den ændret og ikke gemt, gemmes den som en ny bane, så intet går tabt.
 * Giver den gemte bane, eller null, hvis der ikke var noget at redde.
 */
export function redKladde(store: KeyValueStore, spiller: string | null | undefined, nu: number): EgenBane | null {
  const kladde = hentKladde(store, spiller);
  let aendret = false;
  try {
    aendret = store.getItem(storageKey(spiller, AENDRET)) === '1';
  } catch {
    // spærret lager
  }
  if (!kladde || !aendret) return null;
  const g = gemEgenBane(store, spiller, kladde, nu);
  if (g) kladdeGemt(store, spiller);
  return g;
}

/**
 * Barnet har lavet baner uden login og logger nu ind: banerne flyttes over til profilen (nyeste først). Gæstens kladde
 * bliver profilens kladde, hvis profilen ikke har sin egen; ellers gemmes den som en bane, hvis den er ændret.
 * Intet slettes hos gæsten, før det er gemt i profilen. Giver antallet af flyttede baner.
 */
export function flytGaestBaner(store: KeyValueStore, spiller: string): number {
  if (!spiller) return 0;
  const gaest = hentEgneBaner(store, null);
  let n = 0;
  // ældste først, så rækkefølgen (nyeste først) holder
  for (const b of [...gaest].reverse()) {
    const tiled = hentEgenBane(store, null, b.id);
    if (tiled === null) {
      sletEgenBane(store, null, b.id);
      continue;
    }
    if (!gemEgenBaneAltid(store, spiller, tiled, b)) continue;
    sletEgenBane(store, null, b.id);
    n++;
  }
  const kladde = hentKladde(store, null);
  if (kladde) {
    let aendret = false;
    try {
      aendret = store.getItem(storageKey(null, AENDRET)) === '1';
    } catch {
      // spærret lager
    }
    const flyttet = !hentKladde(store, spiller)
      ? aendret
        ? gemKladde(store, spiller, kladde)
        : nyKladde(store, spiller, kladde)
      : !aendret || !!gemEgenBane(store, spiller, kladde, Date.now());
    if (flyttet) {
      sletNoegle(store, storageKey(null, KLADDE));
      sletNoegle(store, storageKey(null, AENDRET));
    }
  }
  return n;
}

/** En bane, der allerede ligger i profilens liste med præcis dette indhold, eller null. */
export function findEgenBane(store: KeyValueStore, spiller: string | null | undefined, tiled: string): EgenBane | null {
  return hentEgneBaner(store, spiller).find((b) => hentEgenBane(store, spiller, b.id) === tiled) ?? null;
}

/** Læg en bane i profilens liste med samme id, eller et nyt, hvis id'et er taget. */
function gemEgenBaneAltid(store: KeyValueStore, spiller: string, tiled: string, b: EgenBane): boolean {
  const liste = hentEgneBaner(store, spiller);
  let id = b.id;
  for (let i = 0; liste.some((x) => x.id === id); i++) id = (b.id.slice(0, 20) + i.toString(36)).slice(0, 24);
  try {
    store.setItem(storageKey(spiller, baneNoegle(id)), tiled);
  } catch {
    return false;
  }
  return save(store, storageKey(spiller, LISTE), [{ id, tid: b.tid }, ...liste]);
}

function sletNoegle(store: KeyValueStore, noegle: string): void {
  try {
    store.removeItem(noegle);
  } catch {
    // et spærret lager: så er der heller intet at slette
  }
}
