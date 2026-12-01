/**
 * Acceptkrav for fase 6i: kattecaféen og katten fra designudkastet.
 * - Kattecaféen laver katte, og en kat kommer ud, når den trænes.
 * - Katten slås ikke.
 * - En fjende, der kommer tæt på katten, stopper op og klapper den, og slår imens ikke katten.
 * - Bagefter går fjenden videre, og den klapper ikke igen lige med det samme (den holdes ikke fast for evigt).
 * - Fjender, der flyver, og ens egne figurer klapper ikke.
 */
import { describe, expect, it } from 'vitest';
import { testBane, t } from '../core/testhjaelp';
import { Verden, type Figur } from '../core/verden';
import { katalog } from './index';

const verden = () => new Verden(katalog, testBane(24, [], [t('borg', 0, 2, 2)], 'sandkasse', { arbejdere: 0 }));
const skabt = (v: Verden, navn: string, hold: 0 | 1 | 2, kol: number, raek: number): Figur => v.skab(navn, hold, kol, raek)!;
const sted = (f: Figur) => [f.x, f.y];

describe('Fase 6i: kattecaféen og katten', () => {
  it('kattecaféen laver katte, og en kat kommer ud', () => {
    expect(katalog.egenskaber('kattecafe').laver).toEqual(['kat']);
    const v = verden();
    const cafe = v.saetBygning('kattecafe', 0, 12, 12, true)!;
    expect(v.traen(cafe.id, 'kat')).toBe('ok');
    v.koer(katalog.figurer.get('kat')!.traeningstid + 1);
    expect(v.figurer.some((f) => f.navn === 'kat' && f.hold === 0)).toBe(true);
  });

  it('katten slås ikke', () => {
    expect(katalog.egenskaber('kat').angreb).toBeUndefined();
  });

  it('en fjende tæt på katten stopper op og klapper den og slår den ikke imens', () => {
    const v = verden();
    const kat = skabt(v, 'kat', 0, 12, 12);
    const trold = skabt(v, 'trold', 1, 13, 12);
    v.trin();
    expect(v.staarStille(trold)).toBe(true);
    expect(v.tagHaendelser().some((h) => h.t === 'klap' && h.fra === kat.id && h.til === trold.id)).toBe(true);
    const foer = sted(trold);
    v.koer(3);
    expect(sted(trold)).toEqual(foer);
    expect(kat.liv).toBe(kat.maksLiv);
  });

  it('bagefter går fjenden videre og klapper ikke igen lige med det samme', () => {
    const v = verden();
    skabt(v, 'kat', 0, 12, 12);
    const trold = skabt(v, 'trold', 1, 13, 12);
    v.flyt([trold.id], 20, 12);
    v.trin();
    const foer = sted(trold);
    v.koer(4.5);
    // klappetiden (4 s) er gået: trolden går videre, selv om den stadig er tæt på katten
    expect(v.staarStille(trold)).toBe(false);
    v.koer(1);
    expect(sted(trold)).not.toEqual(foer);
  });

  it('fjender, der flyver, og egne figurer klapper ikke', () => {
    const v = verden();
    skabt(v, 'kat', 0, 12, 12);
    const flyver = skabt(v, 'flyveoegle', 1, 13, 12);
    const egen = skabt(v, 'ridder', 0, 11, 12);
    v.trin();
    expect(v.staarStille(flyver)).toBe(false);
    expect(v.staarStille(egen)).toBe(false);
  });

  it('når pausen er gået, kan samme fjende klappe igen', () => {
    const v = verden();
    skabt(v, 'kat', 0, 12, 12);
    // en enhjørning slås ikke, så katten overlever, og fjenden bliver stående tæt ved den
    const trold = skabt(v, 'enhjoerning', 1, 13, 12);
    v.trin();
    expect(v.staarStille(trold)).toBe(true);
    v.koer(4.2);
    expect(v.staarStille(trold)).toBe(false);
    v.koer(6.2);
    expect(v.staarStille(trold)).toBe(true);
  });

  it('en fjende, der står stille, heler stadig sine egne', () => {
    const v = verden();
    skabt(v, 'kat', 0, 12, 12);
    const enhjoerning = skabt(v, 'enhjoerning', 1, 13, 12);
    const saaret = skabt(v, 'trold', 1, 14, 13);
    saaret.liv = 100;
    v.flyt([saaret.id], 14, 13);
    v.trin();
    expect(v.staarStille(enhjoerning)).toBe(true);
    v.koer(3);
    expect(saaret.liv).toBeGreaterThan(100);
  });
});
