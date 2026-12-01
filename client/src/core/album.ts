/**
 * Samlealbummet (planens afsnit 4): hver figur, barnet kan lave, har en plads i albummet.
 * Figuren dukker op, første gang barnet har lavet den. Albummet ligger i localStorage pr. profil (via profil.ts).
 *
 * Ingen Phaser og intet DOM her.
 */
import type { Katalog } from './indhold';
import { load, save, storageKey, type KeyValueStore } from './profil';

/** Figurerne i albummet, i den rækkefølge de vises: de billigste først, så de første sider fyldes hurtigt. */
export function albumFigurer(k: Katalog): string[] {
  const kan = new Set<string>();
  for (const b of k.bygninger.values()) {
    // Det, barnet bygger, og borgen (som laver arbejderne). Fjendens borg og port er kun fjendens.
    if (b.kunHold === 'fjende' || (!b.kanBygges && b.kunHold !== 'spiller')) continue;
    for (const f of k.egenskaber(b.navn).laver) kan.add(f);
  }
  const pris = (n: string) => {
    const p = k.figurer.get(n)!.pris;
    return p.trae + p.guld;
  };
  return [...kan].filter((n) => k.figurer.has(n)).sort((a, b) => pris(a) - pris(b) || a.localeCompare(b));
}

/** De figurer, barnet har lavet. Ukendte og ødelagte værdier springes over. */
export function hentAlbum(store: KeyValueStore, spiller: string | null | undefined): Set<string> {
  const raa = load<unknown>(store, storageKey(spiller, 'album'), []);
  return new Set(Array.isArray(raa) ? raa.filter((x): x is string => typeof x === 'string' && /^[a-z][a-z0-9-]{0,31}$/.test(x)) : []);
}

/** Barnet har lavet en figur. Giver true, hvis den er ny i albummet (og så er den gemt). */
export function tilAlbum(store: KeyValueStore, spiller: string | null | undefined, navn: string, k: Katalog): boolean {
  if (!albumFigurer(k).includes(navn)) return false;
  const a = hentAlbum(store, spiller);
  if (a.has(navn)) return false;
  a.add(navn);
  save(store, storageKey(spiller, 'album'), [...a].sort());
  return true;
}
