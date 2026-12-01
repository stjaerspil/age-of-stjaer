/**
 * Acceptkrav for fase 6d: dinoreden og dens tre dinosaurer.
 * - Dinoreden kan bygges og laver triceratops, T-rex og flyveøgle.
 * - Triceratopsen vælter en mur hurtigere end en ridder.
 * - T-rex vinder over to fjendtlige riddere, som en ridder alene taber til.
 * - Flyveøglen flyver hen over vand og mure.
 */
import { describe, expect, it } from 'vitest';
import { testBane, t } from '../core/testhjaelp';
import { Verden, type Figur } from '../core/verden';
import { katalog } from './index';

const verden = (rows: string[] = []) => new Verden(katalog, testBane(24, rows, [t('borg', 0, 2, 2)], 'sandkasse', { arbejdere: 0 }));
const skabt = (v: Verden, navn: string, hold: 0 | 1 | 2, kol: number, raek: number): Figur => v.skab(navn, hold, kol, raek)!;

/** Sekunder, det tager figuren at vælte en fjendtlig mur. */
function tidForMur(navn: string): number {
  const v = verden();
  const mur = v.saetBygning('mur', 1, 12, 12, true)!;
  const f = skabt(v, navn, 0, 11, 12);
  v.angrib([f.id], mur.id);
  let tid = 0;
  while (v.bygninger.includes(mur) && mur.liv > 0 && tid < 120) {
    v.koer(0.5);
    tid += 0.5;
  }
  return tid;
}

describe('Fase 6d: dinoreden', () => {
  it('kan bygges og laver triceratops, T-rex og flyveøgle', () => {
    const d = katalog.bygninger.get('dinorede')!;
    expect(d.kanBygges).toBe(true);
    expect(katalog.egenskaber('dinorede').laver).toEqual(['triceratops', 'trex', 'flyveoegle']);
  });

  it('triceratopsen vælter en mur mindst dobbelt så hurtigt som en ridder', () => {
    const tri = tidForMur('triceratops');
    const ridder = tidForMur('ridder');
    expect(tri).toBeLessThan(120);
    expect(tri * 2).toBeLessThanOrEqual(ridder);
  });

  it('T-rex vinder over to fjendtlige riddere, som en ridder alene taber til', () => {
    const kamp = (navn: string) => {
      const v = verden();
      const helt = skabt(v, navn, 0, 10, 10);
      const fjender = [skabt(v, 'ridder', 1, 12, 10), skabt(v, 'ridder', 1, 12, 11)];
      v.angrib([helt.id], fjender[0].id);
      v.koer(60);
      return { lever: v.figurer.includes(helt), fjenderTilbage: fjender.filter((f) => v.figurer.includes(f)).length };
    };
    expect(kamp('trex')).toEqual({ lever: true, fjenderTilbage: 0 });
    expect(kamp('ridder').lever).toBe(false);
  });

  it('flyveøglen flyver over vand, men T-rex kan ikke', () => {
    const vand = '~'.repeat(24);
    const v = verden(['', '', '', '', '', '', '', '', '', '', '', vand, vand]);
    const f = skabt(v, 'flyveoegle', 0, 6, 8);
    const rex = skabt(v, 'trex', 0, 8, 8);
    v.flyt([f.id], 6, 18);
    v.flyt([rex.id], 8, 18);
    v.koer(30);
    expect([Math.floor(f.x), Math.floor(f.y)]).toEqual([6, 18]);
    expect(Math.floor(rex.y)).toBeLessThan(11);
  });
});
