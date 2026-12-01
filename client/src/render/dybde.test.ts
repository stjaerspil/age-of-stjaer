import { describe, expect, it } from 'vitest';
import { bygningsDybde, figurDybde, pyntDybde } from './dybde';

/**
 * En borg på 2 x 2 tern: (4, 4) til (5, 5). Positionerne nedenfor er ternenes midter (k, r), og figurDybde får
 * kernens tal, hvor midten af ternet (k, r) er (k + 0,5, r + 0,5).
 */
const borg = { kol: 4, raek: 4, s: 2 };
const fig = (k: number, r: number, b = [borg]) => figurDybde(k + 0.5, r + 0.5, b);
const foran = (k: number, r: number) => fig(k, r) > bygningsDybde(borg);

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
    expect(fig(20, 30)).toBe(fig(20, 30, []));
    expect(fig(1, 2, [])).toBeLessThan(fig(2, 2, []));
  });

  it('en figur på ternet ved siden af et lille hus står rigtigt', () => {
    const hus = { kol: 4, raek: 4, s: 1 };
    expect(fig(3, 4, [hus])).toBeLessThan(bygningsDybde(hus)); // til venstre og bagved
    expect(fig(4, 3, [hus])).toBeLessThan(bygningsDybde(hus));
    expect(fig(5, 4, [hus])).toBeGreaterThan(bygningsDybde(hus)); // ved højre flade
    expect(fig(4, 5, [hus])).toBeGreaterThan(bygningsDybde(hus));
  });

  it('et træ ved en bygnings forreste flade står foran den, og bag den ved den bageste', () => {
    expect(pyntDybde(6, 3)).toBeGreaterThan(bygningsDybde(borg));
    expect(pyntDybde(3, 6)).toBeGreaterThan(bygningsDybde(borg));
    expect(pyntDybde(3, 5)).toBeLessThan(bygningsDybde(borg));
    expect(pyntDybde(5, 3)).toBeLessThan(bygningsDybde(borg));
  });

  it('et træ står foran figurer bag det og bag figurer foran det', () => {
    expect(pyntDybde(5, 5)).toBeGreaterThan(fig(5, 4, []));
    expect(pyntDybde(5, 5)).toBeGreaterThan(fig(4, 5, []));
    expect(pyntDybde(5, 5)).toBeLessThan(fig(5, 6, []));
    expect(pyntDybde(5, 5)).toBeLessThan(fig(6, 5, []));
  });
});
