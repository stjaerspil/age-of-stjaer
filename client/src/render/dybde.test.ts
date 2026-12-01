import { describe, expect, it } from 'vitest';
import { bygningsDybde, figurDybde, pyntDybde } from './dybde';

/** En borg på 2 x 2 tern: (4, 4) til (5, 5). Dens forreste flader ligger ved kol 5,5 og raek 5,5. */
const borg = { kol: 4, raek: 4, s: 2 };
const foran = (x: number, y: number) => figurDybde(x, y, [borg]) > bygningsDybde(borg);

describe('Dybden', () => {
  it('en figur foran borgen står foran, også ved siden af dens forreste hjørne', () => {
    expect(foran(6, 6)).toBe(true);
    expect(foran(4.5, 6)).toBe(true); // foran venstre flade
    expect(foran(6, 4)).toBe(true); // ved højre flade: samme kol + raek som borgens midte
    expect(foran(6, 3.2)).toBe(true);
  });

  it('en figur bag borgen står bagved, også ved siden af dens bageste hjørne', () => {
    expect(foran(3, 3)).toBe(false);
    expect(foran(3, 5)).toBe(false); // venstre for borgen: samme kol + raek som borgens midte
    expect(foran(5, 3)).toBe(false);
    expect(foran(3, 4.5)).toBe(false);
    expect(foran(2.8, 6.4)).toBe(true); // foran til venstre: nået forbi den forreste venstre flade
  });

  it('langt fra bygninger er dybden bare kol + raek', () => {
    expect(figurDybde(20, 30, [borg])).toBe(figurDybde(20, 30, []));
    expect(figurDybde(1, 2, [])).toBeLessThan(figurDybde(2, 2, []));
  });

  it('et træ står foran figurer bag det og bag figurer foran det', () => {
    expect(pyntDybde(5, 5)).toBeGreaterThan(figurDybde(5, 4, []));
    expect(pyntDybde(5, 5)).toBeLessThan(figurDybde(5, 6, []));
    expect(pyntDybde(5, 5)).toBeLessThan(figurDybde(6, 5, []));
  });
});
