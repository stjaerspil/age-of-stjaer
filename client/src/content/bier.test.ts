/**
 * Acceptkrav for fase 6k: bistadet fra designudkastet.
 * - Bistadet kan bygges.
 * - En fjende, der kommer tæt på bistadet, bliver stukket og løber væk fra det.
 * - Samme fjende stikkes ikke hvert øjeblik, kun med en pause imellem.
 * - Egne figurer jages ikke, og et bistade, der ikke er bygget færdigt, gør intet.
 * - Bierne gør ikke stadet eller borgen bag det usårlig: fjender, der kommer igen, kan angribe.
 */
import { describe, expect, it } from 'vitest';
import { testBane, t } from '../core/testhjaelp';
import { Verden, type Figur } from '../core/verden';
import { katalog } from './index';

const verden = () => new Verden(katalog, testBane(24, [], [t('borg', 0, 2, 2)], 'sandkasse', { arbejdere: 0 }));
const skabt = (v: Verden, navn: string, hold: 0 | 1 | 2, kol: number, raek: number): Figur => v.skab(navn, hold, kol, raek)!;
const fra = (f: Figur, kol: number, raek: number) => Math.hypot(f.x - (kol + 0.5), f.y - (raek + 0.5));

describe('Fase 6k: bistadet', () => {
  it('bistadet kan bygges', () => {
    const d = katalog.bygninger.get('bistade')!;
    expect(d.kanBygges).toBe(true);
    const v = verden();
    v.giv(0, { trae: 500, guld: 500 });
    expect(v.saetBygning('bistade', 0, 12, 12, false)).not.toBeNull();
  });

  it('en fjende tæt på bliver stukket og løber væk', () => {
    const v = verden();
    v.saetBygning('bistade', 0, 12, 12, true);
    const trold = skabt(v, 'trold', 1, 14, 12);
    v.trin();
    expect(trold.liv).toBeLessThan(trold.maksLiv);
    expect(trold.ordre.t).toBe('gaa');
    v.koer(4);
    expect(fra(trold, 12, 12)).toBeGreaterThan(3.5);
  });

  it('samme fjende stikkes ikke hvert øjeblik', () => {
    const v = verden();
    v.saetBygning('bistade', 0, 12, 12, true);
    const trold = skabt(v, 'trold', 1, 13, 12);
    v.staaStille(trold, 30);
    v.koer(1);
    expect(trold.maksLiv - trold.liv).toBe(5);
    v.koer(19.5);
    expect(trold.maksLiv - trold.liv).toBe(10);
  });

  it('egne figurer jages ikke, og et bistade, der ikke er færdigt, gør intet', () => {
    const v = verden();
    v.saetBygning('bistade', 0, 12, 12, true);
    const ridder = skabt(v, 'ridder', 0, 13, 12);
    v.koer(2);
    expect(ridder.liv).toBe(ridder.maksLiv);
    const v2 = verden();
    v2.giv(0, { trae: 500, guld: 500 });
    v2.saetBygning('bistade', 0, 12, 12, false);
    const trold = skabt(v2, 'trold', 1, 13, 12);
    v2.staaStille(trold, 30);
    v2.koer(2);
    expect(trold.liv).toBe(trold.maksLiv);
  });

  it('bierne gør ikke stadet eller borgen bag det usårlig', () => {
    const v = verden();
    const stade = v.saetBygning('bistade', 0, 12, 12, true)!;
    const trold = skabt(v, 'trold', 1, 17, 12);
    v.angrib([trold.id], stade.id);
    v.koer(60);
    expect(stade.liv < stade.maksLiv || !v.bygninger.includes(stade)).toBe(true);

    const v2 = new Verden(katalog, testBane(24, [], [t('borg', 0, 10, 10)], 'sandkasse', { arbejdere: 0 }));
    v2.saetBygning('bistade', 0, 13, 10, true);
    const borg = v2.bygninger.find((b) => b.navn === 'borg')!;
    const trolde = [skabt(v2, 'trold', 1, 18, 10), skabt(v2, 'trold', 1, 18, 11), skabt(v2, 'trold', 1, 18, 12)];
    v2.angrib(trolde.map((f) => f.id), borg.id);
    v2.koer(60);
    expect(borg.liv).toBeLessThan(borg.maksLiv);
  });
});
