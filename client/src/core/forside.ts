/**
 * Reglerne bag forsiden (Martin 13/12-2026: "Gør AoS-forsiden mere overskuelig").
 *
 * - Sværheden vælges ikke længere med 1-3 stjerner, men ved at vælge modstander: én fjenderidder (let), to (normal)
 *   eller riddere med en kæmpetrold (svær).
 * - Det, man har vundet, vises som medaljer: bronze (let), sølv (normal) og guld (svær). Medaljerne bygger på de gemte
 *   stjerner (1-3), så intet fremskridt går tabt.
 * - Spillets baner ligger på en sti, der snor sig nedefra og op.
 *
 * Ingen Phaser og intet DOM her.
 */
import type { Svaerhed } from './indhold';
import { SVAERHEDER, stjernerFor } from './fremskridt';

export type Medalje = 'bronze' | 'solv' | 'guld';

export const MEDALJE: Record<Svaerhed, Medalje> = { let: 'bronze', normal: 'solv', svaer: 'guld' };

/** Har barnet vundet banen på denne sværhed (eller en sværere)? */
export const vundetPaa = (stjerner: number, s: Svaerhed): boolean => stjerner >= stjernerFor(s);

/** Banens bedste medalje, eller null, hvis den ikke er vundet. */
export function bedsteMedalje(stjerner: number): Medalje | null {
  const i = Math.min(Math.floor(stjerner), SVAERHEDER.length) - 1;
  return i >= 0 ? MEDALJE[SVAERHEDER[i]] : null;
}

/** Den sværhed, der fremhæves: den letteste, barnet ikke har vundet endnu (svær, når alle er vundet). */
export function naesteSvaerhed(stjerner: number): Svaerhed {
  return SVAERHEDER[Math.max(0, Math.min(Math.floor(stjerner), SVAERHEDER.length - 1))];
}

/** Den bane, ridderen står ved på stien: den første åbne bane uden medalje, eller null, når alle er vundet. */
export function naesteBane(baner: readonly { navn: string; aaben: boolean; stjerner: number }[]): string | null {
  return baner.find((b) => b.aaben && b.stjerner === 0)?.navn ?? null;
}

export interface Punkt {
  x: number;
  y: number;
}

/**
 * Midten af hvert stop på stien. Banerne ligger i rækker nedefra og op, og hver anden række går baglæns, så stien snor
 * sig som en slange. Rækkerne skubbes lidt op og ned, så den ikke ser ud som et gitter.
 *
 * @param n antal baner
 * @param bredde stiens bredde i punkter
 * @param kolonner baner pr. række
 * @param raekke højden på en række
 * @param kant luft til venstre og højre og forneden og foroven
 * @returns punkterne og stiens samlede højde
 */
export function stiPunkter(n: number, bredde: number, kolonner: number, raekke: number, kant: number): { punkter: Punkt[]; hoejde: number } {
  const k = Math.max(1, Math.floor(kolonner));
  const raekker = Math.max(1, Math.ceil(n / k));
  const hoejde = raekker * raekke + 2 * kant;
  const felt = (bredde - 2 * kant) / k;
  const punkter: Punkt[] = [];
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / k);
    const c = i % k;
    const kol = r % 2 === 0 ? c : k - 1 - c;
    // Lidt op og ned inden for rækken (højst en sjettedel af rækken).
    const boelge = (c % 2 === 0 ? 1 : -1) * raekke * 0.12;
    punkter.push({ x: kant + felt * (kol + 0.5), y: hoejde - kant - raekke * (r + 0.5) + boelge });
  }
  return { punkter, hoejde };
}

/** En blød kurve (SVG-sti) gennem punkterne (Catmull-Rom som kubiske kurver). */
export function stiKurve(p: readonly Punkt[]): string {
  if (p.length === 0) return '';
  const r = (v: number) => Math.round(v * 10) / 10;
  let d = `M${r(p[0].x)} ${r(p[0].y)}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)];
    const b = p[i];
    const c = p[i + 1];
    const e = p[Math.min(p.length - 1, i + 2)];
    const c1 = { x: b.x + (c.x - a.x) / 6, y: b.y + (c.y - a.y) / 6 };
    const c2 = { x: c.x - (e.x - b.x) / 6, y: c.y - (e.y - b.y) / 6 };
    d += ` C${r(c1.x)} ${r(c1.y)} ${r(c2.x)} ${r(c2.y)} ${r(c.x)} ${r(c.y)}`;
  }
  return d;
}
