import { describe, expect, it } from 'vitest';
import { bedsteMedalje, MEDALJE, naesteBane, naesteSvaerhed, stiKurve, stiPunkter, vundetPaa } from './forside';

describe('Forsiden', () => {
  it('medaljer i stedet for stjerner: bronze let, sølv normal, guld svær', () => {
    expect(MEDALJE).toEqual({ let: 'bronze', normal: 'solv', svaer: 'guld' });
    expect([0, 1, 2, 3].map(bedsteMedalje)).toEqual([null, 'bronze', 'solv', 'guld']);
  });

  it('en sejr på en sværere modstander tæller også for de lettere', () => {
    expect(vundetPaa(2, 'let')).toBe(true);
    expect(vundetPaa(2, 'normal')).toBe(true);
    expect(vundetPaa(2, 'svaer')).toBe(false);
    expect(vundetPaa(0, 'let')).toBe(false);
  });

  it('fremhæver den letteste modstander, barnet ikke har slået', () => {
    expect([0, 1, 2, 3].map(naesteSvaerhed)).toEqual(['let', 'normal', 'svaer', 'svaer']);
  });

  it('ridderen står ved den første åbne bane uden medalje', () => {
    const b = (navn: string, aaben: boolean, stjerner: number) => ({ navn, aaben, stjerner });
    expect(naesteBane([b('a', true, 2), b('b', true, 0), b('c', false, 0)])).toBe('b');
    expect(naesteBane([b('a', true, 2), b('b', true, 1)])).toBe(null);
    expect(naesteBane([])).toBe(null);
  });

  it('stien snor sig nedefra og op, og hver anden række går baglæns', () => {
    const { punkter, hoejde } = stiPunkter(7, 1000, 4, 200, 50);
    expect(hoejde).toBe(2 * 200 + 100);
    expect(punkter).toHaveLength(7);
    // Første række: venstre mod højre, forneden.
    expect(punkter[0].x).toBeLessThan(punkter[3].x);
    expect(punkter[0].y).toBeGreaterThan(punkter[4].y);
    // Anden række: højre mod venstre, ovenover.
    expect(punkter[4].x).toBeGreaterThan(punkter[6].x);
    expect(punkter[4].x).toBe(punkter[3].x);
    // Alt ligger inden for stien.
    for (const p of punkter) {
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(1000);
      expect(p.y).toBeGreaterThan(0);
      expect(p.y).toBeLessThan(hoejde);
    }
  });

  it('en smal skærm giver flere rækker', () => {
    expect(stiPunkter(7, 390, 2, 170, 20).hoejde).toBe(4 * 170 + 40);
  });

  it('kurven går gennem alle punkter', () => {
    const p = [
      { x: 0, y: 100 },
      { x: 50, y: 80 },
      { x: 100, y: 100 },
    ];
    const d = stiKurve(p);
    expect(d.startsWith('M0 100')).toBe(true);
    expect(d.endsWith('100 100')).toBe(true);
    expect(d.match(/C/g)).toHaveLength(2);
    expect(stiKurve([])).toBe('');
  });
});
