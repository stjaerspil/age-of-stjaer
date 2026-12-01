/**
 * Acceptkrav for fase 6j: pindsvin og pingvin fra designudkastet (laves i dyrehulen).
 * - Dyrehulen laver også pindsvin og pingviner.
 * - Pindsvinet stikker alle fjender i en flok, det ruller igennem.
 * - Samme fjende stikkes ikke igen før pausen er gået.
 * - En fjende, der slår pindsvinet, stikker sig.
 * - Pingvinen glider hurtigere end en ridder løber, og kommer først frem.
 */
import { describe, expect, it } from 'vitest';
import { testBane, t } from '../core/testhjaelp';
import { Verden, type Figur } from '../core/verden';
import { katalog } from './index';

const verden = () => new Verden(katalog, testBane(24, [], [t('borg', 0, 2, 2)], 'sandkasse', { arbejdere: 0 }));
const skabt = (v: Verden, navn: string, hold: 0 | 1 | 2, kol: number, raek: number): Figur => v.skab(navn, hold, kol, raek)!;

describe('Fase 6j: pindsvin og pingvin', () => {
  it('dyrehulen laver også pindsvin og pingviner', () => {
    const laver = katalog.egenskaber('dyrehule').laver;
    expect(laver).toContain('pindsvin');
    expect(laver).toContain('pingvin');
    const v = verden();
    const hule = v.saetBygning('dyrehule', 0, 12, 12, true)!;
    expect(v.traen(hule.id, 'pingvin')).toBe('ok');
    v.koer(katalog.figurer.get('pingvin')!.traeningstid + 1);
    expect(v.figurer.some((f) => f.navn === 'pingvin' && f.hold === 0)).toBe(true);
  });

  it('pindsvinet stikker alle fjender i en flok, det ruller igennem', () => {
    const v = verden();
    // trolde, der står stille (som når de klapper en kat), så kun pindsvinet gør skade
    const flok = [skabt(v, 'trold', 1, 12, 12), skabt(v, 'trold', 1, 14, 12), skabt(v, 'trold', 1, 16, 12)];
    for (const f of flok) v.staaStille(f, 30);
    const p = skabt(v, 'pindsvin', 0, 9, 12);
    v.flyt([p.id], 20, 12);
    v.koer(6);
    for (const f of flok) expect(f.liv).toBeLessThan(f.maksLiv);
    expect(p.x).toBeGreaterThan(16);
  });

  it('samme fjende stikkes ikke igen, før pausen er gået', () => {
    const v = verden();
    const fjende = skabt(v, 'trold', 1, 12, 12);
    v.staaStille(fjende, 30);
    const p = skabt(v, 'pindsvin', 0, 12, 12);
    v.flyt([p.id], 12, 12);
    v.koer(1.2);
    expect(fjende.maksLiv - fjende.liv).toBe(14);
    v.koer(0.5);
    expect(fjende.maksLiv - fjende.liv).toBe(28);
  });

  it('en fjende, der slår pindsvinet, stikker sig', () => {
    const v = verden();
    const p = skabt(v, 'pindsvin', 0, 12, 12);
    const ridder = skabt(v, 'fjenderidder', 1, 14, 12);
    v.angrib([ridder.id], p.id);
    v.koer(3);
    expect(p.liv).toBeLessThan(p.maksLiv);
    expect(ridder.liv).toBeLessThan(ridder.maksLiv);
  });

  it('pingvinen glider hurtigere end en ridder løber og kommer først frem', () => {
    expect(katalog.figurer.get('pingvin')!.fart).toBeGreaterThan(katalog.figurer.get('ridder')!.fart * 1.5);
    const v = verden();
    const pingvin = skabt(v, 'pingvin', 0, 6, 10);
    const ridder = skabt(v, 'ridder', 0, 6, 11);
    v.flyt([pingvin.id], 20, 10);
    v.flyt([ridder.id], 20, 11);
    v.koer(4);
    expect(pingvin.x).toBeGreaterThan(ridder.x + 3);
  });
});
