/**
 * Fremskridt og gemt spil pr. profil (i localStorage via profil.ts, Martins afgørelse 30/11).
 *
 * - Stjerner pr. bane: man får lige så mange stjerner, som sværhedsgraden har (LET 1, NORMAL 2, SVÆR 3),
 *   og banen husker den bedste. Så er der noget at gå tilbage efter.
 * - En bane er åben, når banen før den har mindst én stjerne. Den første bane er altid åben.
 * - Ét gemt spil (FORTSÆT): det sidste spil, der ikke er slut.
 *
 * Ingen Phaser og intet DOM her.
 */
import type { Svaerhed } from './indhold';
import { load, save, storageKey, type KeyValueStore } from './profil';

export const SVAERHEDER: readonly Svaerhed[] = ['let', 'normal', 'svaer'];

/** Stjerner for at vinde på en sværhedsgrad. */
export const stjernerFor = (s: Svaerhed): number => SVAERHEDER.indexOf(s) + 1;

export interface Fremskridt {
  /** Bedste antal stjerner (0 til 3) pr. bane ved navn. */
  stjerner: Record<string, number>;
  /** Den sværhedsgrad, barnet sidst valgte. */
  svaerhed: Svaerhed;
}

export interface GemtSpil {
  /** Banens navn (den indbyggede bane, spillet startede fra). */
  bane: string;
  /** Verden.gem(). */
  spil: string;
}

const tomt = (): Fremskridt => ({ stjerner: {}, svaerhed: 'normal' });

/** Læs fremskridtet. Er det ødelagt eller mangler det, fås et tomt, og forkerte værdier springes over. */
export function hentFremskridt(store: KeyValueStore, spiller: string | null | undefined): Fremskridt {
  const raa = load<unknown>(store, storageKey(spiller, 'fremskridt'), null);
  const f = tomt();
  if (typeof raa !== 'object' || raa === null) return f;
  const r = raa as Partial<Fremskridt>;
  if (SVAERHEDER.includes(r.svaerhed as Svaerhed)) f.svaerhed = r.svaerhed as Svaerhed;
  if (typeof r.stjerner === 'object' && r.stjerner !== null) {
    for (const [bane, n] of Object.entries(r.stjerner)) {
      if (typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 3) f.stjerner[bane] = n;
    }
  }
  return f;
}

export function gemFremskridt(store: KeyValueStore, spiller: string | null | undefined, f: Fremskridt): boolean {
  return save(store, storageKey(spiller, 'fremskridt'), f);
}

/** Banen er vundet: husk stjernerne, hvis det er flere end før. Giver det nye fremskridt. */
export function vundet(f: Fremskridt, bane: string, svaerhed: Svaerhed): Fremskridt {
  const n = Math.max(f.stjerner[bane] ?? 0, stjernerFor(svaerhed));
  return { ...f, stjerner: { ...f.stjerner, [bane]: n } };
}

/** Er banen nummer i (i den rækkefølge, de spilles) åben? */
export function erAaben(f: Fremskridt, baner: readonly string[], i: number): boolean {
  return i <= 0 || (f.stjerner[baner[i - 1]] ?? 0) > 0;
}

export function hentGemtSpil(store: KeyValueStore, spiller: string | null | undefined): GemtSpil | null {
  const g = load<unknown>(store, storageKey(spiller, 'gemt-spil'), null);
  if (typeof g !== 'object' || g === null) return null;
  const { bane, spil } = g as Partial<GemtSpil>;
  return typeof bane === 'string' && typeof spil === 'string' ? { bane, spil } : null;
}

export function gemSpil(store: KeyValueStore, spiller: string | null | undefined, g: GemtSpil): boolean {
  return save(store, storageKey(spiller, 'gemt-spil'), g);
}

export function sletGemtSpil(store: KeyValueStore, spiller: string | null | undefined): void {
  try {
    store.removeItem(storageKey(spiller, 'gemt-spil'));
  } catch {
    // et spærret lager: så er der heller intet gemt
  }
}
