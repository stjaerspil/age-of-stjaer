/** Små baner til tests, tegnet som tekst. Bruges kun af tests. */
import type { Bane, BaneTing } from './bane';
import { Kort, type Terraen } from './kort';

const TEGN: Record<string, Terraen> = { '.': 'graes', T: 'skov', G: 'guld', '~': 'vand', '=': 'vadested', '^': 'bjerg', L: 'lava' };

/** Et kvadratisk kort af tekstrækker. Rækker, der mangler, er græs. */
export function tegnKort(n: number, rows: string[] = []): Kort {
  const kort = new Kort(n);
  rows.forEach((row, r) => [...row].forEach((c, k) => kort.saet(k, r, TEGN[c] ?? 'graes')));
  return kort;
}

export function testBane(n: number, rows: string[], ting: BaneTing[], banetype = 'sandkasse', tal: Record<string, number> = {}): Bane {
  return { kort: tegnKort(n, rows), banetype, landskab: 'skoven', ting, tal };
}

export const t = (navn: string, hold: 0 | 1 | 2, kol: number, raek: number): BaneTing => ({ navn, hold, kol, raek });
