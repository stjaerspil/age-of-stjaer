/**
 * Acceptkrav for fase 6e: troldmandstårn, troldmand, dyrehospital og enhjørning.
 * - Troldmandstårnet laver troldmænd og skyder selv fjender, der kommer tæt på.
 * - Troldmanden rammer en fjende på afstand, før fjenden kan nå ham.
 * - Dyrehospitalet heler en såret ridder, der står i nærheden, og laver enhjørninger.
 * - Enhjørningen heler en såret ridder ved siden af sig og løber ikke i kamp.
 */
import { describe, expect, it } from 'vitest';
import { testBane, t } from '../core/testhjaelp';
import { Verden, type Figur } from '../core/verden';
import { katalog } from './index';

const verden = () => new Verden(katalog, testBane(24, [], [t('borg', 0, 2, 2)], 'sandkasse', { arbejdere: 0 }));
const skabt = (v: Verden, navn: string, hold: 0 | 1 | 2, kol: number, raek: number): Figur => v.skab(navn, hold, kol, raek)!;

describe('Fase 6e: troldmandstårn og dyrehospital', () => {
  it('troldmandstårnet laver troldmænd og skyder en fjende, der kommer tæt på', () => {
    const v = verden();
    const taarn = v.saetBygning('troldmandstaarn', 0, 12, 12, true)!;
    const fjende = skabt(v, 'ridder', 1, 15, 12);
    v.koer(3);
    expect(fjende.liv).toBeLessThan(fjende.maksLiv);
    expect(v.traen(taarn.id, 'troldmand')).toBe('ok');
    v.koer(katalog.figurer.get('troldmand')!.traeningstid + 1);
    expect(v.figurer.some((f) => f.navn === 'troldmand' && f.hold === 0)).toBe(true);
  });

  it('troldmanden rammer en fjende på afstand', () => {
    const v = verden();
    const tm = skabt(v, 'troldmand', 0, 10, 10);
    const fjende = skabt(v, 'trold', 1, 14, 10);
    v.angrib([tm.id], fjende.id);
    v.koer(1.5);
    expect(fjende.liv).toBeLessThan(fjende.maksLiv);
    expect(Math.hypot(fjende.x - tm.x, fjende.y - tm.y)).toBeGreaterThan(2);
  });

  it('dyrehospitalet heler en såret ridder i nærheden og laver enhjørninger', () => {
    const v = verden();
    const hosp = v.saetBygning('dyrehospital', 0, 12, 12, true)!;
    const r = skabt(v, 'ridder', 0, 15, 13);
    r.liv = 20;
    v.koer(8);
    expect(r.liv).toBeGreaterThan(40);
    expect(v.traen(hosp.id, 'enhjoerning')).toBe('ok');
    v.koer(katalog.figurer.get('enhjoerning')!.traeningstid + 1);
    expect(v.figurer.some((f) => f.navn === 'enhjoerning' && f.hold === 0)).toBe(true);
    expect(r.liv).toBeGreaterThan(40);
  });

  it('enhjørningen heler en såret ridder ved siden af sig og løber ikke i kamp', () => {
    const v = verden();
    const e = skabt(v, 'enhjoerning', 0, 10, 10);
    const r = skabt(v, 'ridder', 0, 11, 10);
    skabt(v, 'trold', 1, 10, 16);
    r.liv = 20;
    v.koer(3);
    expect(r.liv).toBeGreaterThan(20);
    expect(Math.hypot(e.x - 10.5, e.y - 10.5)).toBeLessThan(1);
  });
});
