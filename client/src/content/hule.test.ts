/**
 * Acceptkrav for fase 6f: dyrehulen fra version 1 og dens dyr.
 * - Dyrehulen laver elefant, drage, abe og ørn, og en elefant kommer ud, når den trænes.
 * - Elefanten er mere end dobbelt så hurtig som en ridder og vinder over to fjendtlige riddere.
 * - Dragen flyver over vand og spyr ild på en fjende på den anden side.
 * - Aben rammer en fjende på afstand.
 * - Ørnen flyver over vand, men gør næsten intet ved en mur og går ikke selv efter bygninger.
 */
import { describe, expect, it } from 'vitest';
import { testBane, t } from '../core/testhjaelp';
import { Verden, type Figur } from '../core/verden';
import { katalog } from './index';

const verden = (rows: string[] = []) => new Verden(katalog, testBane(24, rows, [t('borg', 0, 2, 2)], 'sandkasse', { arbejdere: 0 }));
const skabt = (v: Verden, navn: string, hold: 0 | 1 | 2, kol: number, raek: number): Figur => v.skab(navn, hold, kol, raek)!;
const vand = '~'.repeat(24);

describe('Fase 6f: dyrehulen', () => {
  it('laver elefant, drage, abe og ørn, og en elefant kommer ud', () => {
    expect(katalog.egenskaber('dyrehule').laver).toEqual(['elefant', 'drage', 'abe', 'oern', 'jordhaj', 'lavabamse', 'pindsvin', 'pingvin']);
    const v = verden();
    const hule = v.saetBygning('dyrehule', 0, 12, 12, true)!;
    expect(v.traen(hule.id, 'elefant')).toBe('ok');
    v.koer(katalog.figurer.get('elefant')!.traeningstid + 1);
    expect(v.figurer.some((f) => f.navn === 'elefant' && f.hold === 0)).toBe(true);
  });

  it('elefanten er mere end dobbelt så hurtig som en ridder og vinder over to fjendtlige riddere', () => {
    expect(katalog.figurer.get('elefant')!.fart).toBeGreaterThan(2 * katalog.figurer.get('ridder')!.fart);
    const v = verden();
    const el = skabt(v, 'elefant', 0, 10, 10);
    const fjender = [skabt(v, 'ridder', 1, 12, 10), skabt(v, 'ridder', 1, 12, 11)];
    v.angrib([el.id], fjender[0].id);
    v.koer(60);
    expect(v.figurer).toContain(el);
    for (const f of fjender) expect(v.figurer).not.toContain(f);
  });

  it('dragen flyver over vand og spyr ild på en fjende på den anden side', () => {
    const v = verden(['', '', '', '', '', '', '', '', '', '', '', vand, vand]);
    const d = skabt(v, 'drage', 0, 6, 8);
    const fjende = skabt(v, 'trold', 1, 6, 16);
    v.angrib([d.id], fjende.id);
    v.koer(10);
    expect(fjende.liv).toBeLessThan(fjende.maksLiv);
  });

  it('aben rammer en fjende på afstand', () => {
    const v = verden();
    const a = skabt(v, 'abe', 0, 10, 10);
    const fjende = skabt(v, 'trold', 1, 14, 10);
    v.angrib([a.id], fjende.id);
    v.koer(1.5);
    expect(fjende.liv).toBeLessThan(fjende.maksLiv);
    // aben stod allerede inden for rækkevidde og har kastet uden at gå
    expect([a.x, a.y]).toEqual([10.5, 10.5]);
  });

  it('ørnen flyver over vand, men gør næsten intet ved en mur', () => {
    const v = verden(['', '', '', '', '', '', '', '', '', '', '', vand, vand]);
    const o = skabt(v, 'oern', 0, 6, 8);
    v.flyt([o.id], 6, 18);
    v.koer(10);
    expect([Math.floor(o.x), Math.floor(o.y)]).toEqual([6, 18]);
    const mur = v.saetBygning('mur', 1, 8, 18, true)!;
    v.angrib([o.id], mur.id);
    v.koer(15);
    expect(mur.liv).toBeLessThan(mur.maksLiv);
    expect(mur.liv).toBeGreaterThan(mur.maksLiv * 0.8);
  });

  it('ørnen går ikke selv efter fjendens bygninger, men en elefant gør', () => {
    const v = verden();
    const borg = v.saetBygning('fjendeborg', 1, 14, 14, true)!;
    const o = skabt(v, 'oern', 0, 11, 11);
    v.koer(5);
    expect(o.ordre.t).toBe('hvil');
    expect(borg.liv).toBe(borg.maksLiv);
    const el = skabt(v, 'elefant', 0, 11, 12);
    v.koer(1);
    expect(el.ordre.t).toBe('angrib');
  });
});
