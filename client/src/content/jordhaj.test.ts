/**
 * Acceptkrav for fase 6p: jordhajen og lavabamsen fra version 1, som laves i dyrehulen.
 * - Jordhajen svømmer under jorden, også under mure og vand. Den finder selv en fjende, sluger den (400 skade)
 *   og er så væk.
 * - Jordhajen kan ikke rammes: fjender går ikke efter den, og skud og slag gør den intet.
 * - Spilleren kan ikke sende jordhajen efter en bygning (den ville spilde sit ene slag).
 * - Lavabamsens slag brænder alle fjender tæt på målet, ikke kun målet.
 * - Begge laves i dyrehulen.
 */
import { describe, expect, it } from 'vitest';
import { testBane, t } from '../core/testhjaelp';
import { Verden, type Figur } from '../core/verden';
import { katalog } from './index';

const verden = (rows: string[] = []) => new Verden(katalog, testBane(32, rows, [t('borg', 0, 2, 2)], 'sandkasse', { arbejdere: 0 }));
const skabt = (v: Verden, navn: string, hold: 0 | 1 | 2, kol: number, raek: number): Figur => v.skab(navn, hold, kol, raek)!;

describe('Fase 6p: jordhajen og lavabamsen', () => {
  it('begge laves i dyrehulen', () => {
    const e = katalog.egenskaber('dyrehule');
    expect(e.laver).toEqual(expect.arrayContaining(['jordhaj', 'lavabamse']));
  });

  it('jordhajen svømmer under vandet, sluger en trold og er så væk', () => {
    const v = verden(Array.from({ length: 32 }, () => '..............~~~~'));
    const haj = skabt(v, 'jordhaj', 0, 10, 12);
    const trold = skabt(v, 'trold', 1, 20, 12);
    v.staaStille(trold, 60);
    v.angrib([haj.id], trold.id);
    v.koer(10);
    expect(trold.liv).toBeLessThanOrEqual(0);
    expect(v.figurer.find((f) => f.id === haj.id)).toBeUndefined();
    expect(v.figurer.find((f) => f.id === trold.id)).toBeUndefined();
  });

  it('jordhajen finder selv en fjende og sluger kun én', () => {
    const v = verden();
    const haj = skabt(v, 'jordhaj', 0, 10, 12);
    const t1 = skabt(v, 'trold', 1, 15, 12);
    const t2 = skabt(v, 'trold', 1, 15, 13);
    v.koer(8);
    expect(v.figurer.find((f) => f.id === haj.id)).toBeUndefined();
    const levende = [t1, t2].filter((x) => x.liv > 0);
    expect(levende).toHaveLength(1);
  });

  it('jordhajen kan ikke rammes, og fjender går ikke efter den', () => {
    const v = verden();
    const haj = skabt(v, 'jordhaj', 0, 10, 12);
    v.staaStille(haj, 60);
    const trold = skabt(v, 'trold', 1, 11, 12);
    v.staaStille(trold, 60);
    const bue = skabt(v, 'bueskytte', 1, 13, 12);
    v.koer(5);
    expect(bue.ordre.t).not.toBe('angrib');
    v.skade(haj, 50);
    expect(haj.liv).toBe(haj.maksLiv);
  });

  it('jordhajen kan ikke sendes efter en bygning', () => {
    const v = verden();
    const haj = skabt(v, 'jordhaj', 0, 10, 12);
    const hus = v.saetBygning('hus', 1, 16, 12, true)!;
    v.angrib([haj.id], hus.id);
    expect(haj.ordre.t).toBe('hvil');
  });

  it('udkigstårnets klokke og bierne lader jordhajen være', () => {
    const v = verden();
    v.saetBygning('udkigstaarn', 1, 20, 12, true);
    const trold = skabt(v, 'trold', 1, 22, 12);
    const haj = skabt(v, 'jordhaj', 0, 14, 12);
    v.flyt([haj.id], 18, 12, false);
    v.tagHaendelser();
    v.koer(1);
    expect(v.tagHaendelser().filter((h) => h.t === 'klokke')).toHaveLength(0);
    expect(trold.ordre.t).toBe('hvil');

    // bierne stikker ikke hajen og sender den ikke væk fra bistadet
    const v2 = verden();
    const bistade = v2.saetBygning('bistade', 1, 20, 18, true)!;
    const haj2 = skabt(v2, 'jordhaj', 0, 14, 18);
    v2.flyt([haj2.id], 19, 18, false);
    v2.tagHaendelser();
    v2.koer(4);
    expect(v2.tagHaendelser().some((h) => h.t === 'slag' && h.fra === bistade.id && h.til === haj2.id)).toBe(false);
    expect(Math.hypot(haj2.x - 19.5, haj2.y - 18.5)).toBeLessThan(1);
  });

  it('en fjendtlig jordhaj holder ikke en hold stand-bane i gang', () => {
    const hs = new Verden(katalog, testBane(32, [], [t('borg', 0, 2, 2)], 'hold-stand', { boelger: 1 }));
    hs.skab('jordhaj', 1, 20, 20);
    hs.koer(200);
    expect(hs.resultat).not.toBe('igang');
  });

  it('lavabamsens slag brænder alle fjender tæt på målet', () => {
    const v = verden();
    const bamse = skabt(v, 'lavabamse', 0, 10, 12);
    const trolde = [skabt(v, 'trold', 1, 11, 12), skabt(v, 'trold', 1, 12, 12), skabt(v, 'trold', 1, 11, 13)];
    for (const x of trolde) v.staaStille(x, 60);
    v.angrib([bamse.id], trolde[0].id);
    v.koer(1.5);
    for (const x of trolde) expect(x.liv).toBeLessThan(x.maksLiv);
    // en ridder slår kun den ene
    const v2 = verden();
    const ridder = skabt(v2, 'ridder', 0, 10, 12);
    const t2 = [skabt(v2, 'trold', 1, 11, 12), skabt(v2, 'trold', 1, 12, 12)];
    for (const x of t2) v2.staaStille(x, 60);
    v2.angrib([ridder.id], t2[0].id);
    v2.koer(1.5);
    expect(t2[1].liv).toBe(t2[1].maksLiv);
  });
});
