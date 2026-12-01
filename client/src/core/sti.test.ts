import { describe, expect, it } from 'vitest';
import { afstande, afstandTilFelt, findSti } from './sti';

/** Et lille kort skrevet som tekst: # er mur, . er fri. */
function gitter(rows: string[]) {
  const n = rows.length;
  return { n, pris: (k: number, r: number) => (rows[r][k] === '#' ? Infinity : 1) };
}

describe('findSti', () => {
  it('finder den korte vej og går skråt', () => {
    const g = gitter(['....', '....', '....', '....']);
    const sti = findSti({ ...g, start: [0, 0], maal: (k, r) => k === 3 && r === 3, skoen: (k, r) => Math.hypot(3 - k, 3 - r) });
    expect(sti).toEqual([[1, 1], [2, 2], [3, 3]]);
  });

  it('går uden om en mur og skærer ikke hjørner', () => {
    const g = gitter(['.#..', '.#..', '.#..', '....']);
    const sti = findSti({ ...g, start: [0, 0], maal: (k, r) => k === 2 && r === 0, skoen: () => 0 })!;
    expect(sti.at(-1)).toEqual([2, 0]);
    for (const [k, r] of sti) expect(g.pris(k, r)).toBe(1);
    // Fra (0, 2) til (1, 3) skråt er lovligt, men (1, 2) er mur, så hjørnet må ikke skæres: vejen går via (0, 3).
    expect(sti.slice(0, 3)).toEqual([[0, 1], [0, 2], [0, 3]]);
  });

  it('giver null, når målet ikke kan nås, og en tom vej, når man er fremme', () => {
    const g = gitter(['.#.', '.#.', '.#.']);
    expect(findSti({ ...g, start: [0, 0], maal: (k) => k === 2, skoen: () => 0 })).toBeNull();
    expect(findSti({ ...g, start: [0, 0], maal: (k, r) => k === 0 && r === 0, skoen: () => 0 })).toEqual([]);
  });

  it('foretrækker den billige vej', () => {
    // Midten er dyr (fx en fjendemur, der skal væltes), så vejen går udenom, hvis den ikke er for lang.
    const n = 5;
    const pris = (k: number, r: number) => (k === 2 && r < 4 ? 12 : 1);
    const sti = findSti({ n, pris, start: [0, 0], maal: (k, r) => k === 4 && r === 0, skoen: () => 0 })!;
    expect(sti.some(([k, r]) => k === 2 && r === 4)).toBe(true);
  });
});

describe('afstandTilFelt og afstande', () => {
  it('måler fra et punkt til kanten af et felt', () => {
    expect(afstandTilFelt(0.5, 0.5, 1, 0, 2)).toBeCloseTo(0.5);
    expect(afstandTilFelt(1.5, 0.5, 1, 0, 2)).toBe(0);
    expect(afstandTilFelt(0, 0, 3, 4, 1)).toBeCloseTo(5);
  });

  it('tæller skridt fra startternene', () => {
    const g = gitter(['..#', '..#', '...']);
    const d = afstande(3, [[0, 0]], (k, r) => g.pris(k, r) === 1);
    expect(d[0]).toBe(0);
    expect(d[2]).toBe(-1);
    expect(d[2 * 3 + 2]).toBe(4);
  });
});
