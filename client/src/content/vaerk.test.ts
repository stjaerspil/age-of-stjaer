/**
 * Acceptkrav for fase 6h: værksted, katapult og kanontårn fra version 1.
 * - Værkstedet laver katapulter, og en katapult kommer ud, når den trænes.
 * - Kanontårnets kugle rammer alle fjender, der står tæt sammen, men ikke en fjende langt væk.
 * - Et almindeligt tårn rammer kun én ad gangen.
 * - Kuglen rammer hverken egne figurer eller fjender, der flyver.
 * - Katapulten skyder længere end et tårn og vælter et fjendtligt tårn uden selv at blive ramt.
 */
import { describe, expect, it } from 'vitest';
import { testBane, t } from '../core/testhjaelp';
import { Verden, type Figur } from '../core/verden';
import { katalog } from './index';

const verden = () => new Verden(katalog, testBane(24, [], [t('borg', 0, 2, 2)], 'sandkasse', { arbejdere: 0 }));
const skabt = (v: Verden, navn: string, hold: 0 | 1 | 2, kol: number, raek: number): Figur => v.skab(navn, hold, kol, raek)!;
const ramt = (f: Figur) => f.liv < f.maksLiv;

describe('Fase 6h: værksted, katapult og kanontårn', () => {
  it('værkstedet laver katapulter, og en katapult kommer ud', () => {
    expect(katalog.egenskaber('vaerksted').laver).toEqual(['katapult']);
    const v = verden();
    const vaerksted = v.saetBygning('vaerksted', 0, 12, 12, true)!;
    expect(v.traen(vaerksted.id, 'katapult')).toBe('ok');
    v.koer(katalog.figurer.get('katapult')!.traeningstid + 1);
    expect(v.figurer.some((f) => f.navn === 'katapult' && f.hold === 0)).toBe(true);
  });

  it('kanontårnets kugle rammer alle fjender, der står tæt sammen, men ikke en langt væk', () => {
    const v = verden();
    v.saetBygning('kanontaarn', 0, 10, 10, true);
    const klump = [skabt(v, 'trold', 1, 14, 10), skabt(v, 'trold', 1, 14, 11), skabt(v, 'trold', 1, 15, 10)];
    const langt = skabt(v, 'trold', 1, 21, 21);
    v.koer(0.5);
    for (const f of klump) expect(ramt(f)).toBe(true);
    expect(ramt(langt)).toBe(false);
  });

  it('et almindeligt tårn rammer kun én ad gangen', () => {
    const v = verden();
    v.saetBygning('taarn', 0, 10, 10, true);
    const klump = [skabt(v, 'trold', 1, 14, 10), skabt(v, 'trold', 1, 14, 11), skabt(v, 'trold', 1, 15, 10)];
    v.koer(0.5);
    expect(klump.filter(ramt)).toHaveLength(1);
  });

  it('kuglen rammer hverken egne figurer eller fjender, der flyver', () => {
    const v = verden();
    v.saetBygning('kanontaarn', 0, 10, 10, true);
    const fjende = skabt(v, 'trold', 1, 14, 10);
    const egen = skabt(v, 'ridder', 0, 14, 11);
    const flyver = skabt(v, 'flyveoegle', 1, 15, 10);
    // alle går væk mod samme sted, så de ikke slås med hinanden; trolden er tættest på tårnet og bliver målet
    v.flyt([fjende.id, flyver.id], 22, 10);
    v.flyt([egen.id], 22, 11);
    v.koer(0.5);
    expect(ramt(fjende)).toBe(true);
    expect(ramt(egen)).toBe(false);
    expect(ramt(flyver)).toBe(false);
  });

  it('katapulten skyder længere end et tårn og vælter det uden selv at blive ramt', () => {
    const k = katalog.egenskaber('katapult').angreb!;
    expect(k.raekkevidde).toBeGreaterThan(katalog.egenskaber('taarn').angreb!.raekkevidde);
    const v = verden();
    const taarn = v.saetBygning('taarn', 1, 18, 10, true)!;
    const kat = skabt(v, 'katapult', 0, 8, 10);
    v.angrib([kat.id], taarn.id);
    v.koer(40);
    expect(v.bygninger).not.toContain(taarn);
    expect(kat.liv).toBe(kat.maksLiv);
    expect(katalog.egenskaber('kanontaarn').angreb!.raekkevidde).toBeGreaterThan(k.raekkevidde);
  });

  it('kanontårnet rammer en katapult, der beskyder det', () => {
    const v = verden();
    const taarn = v.saetBygning('kanontaarn', 1, 18, 10, true)!;
    const kat = skabt(v, 'katapult', 0, 8, 10);
    v.angrib([kat.id], taarn.id);
    v.koer(20);
    expect(ramt(kat) || !v.figurer.includes(kat)).toBe(true);
  });

  it('stenen mod en stor bygning rammer også fjender, der står op ad den', () => {
    const v = verden();
    const vaerksted = v.saetBygning('vaerksted', 1, 16, 10, true)!;
    const vagt = skabt(v, 'trold', 1, 15, 10);
    const kat = skabt(v, 'katapult', 0, 9, 10);
    // vagten går med mod samme sted som katapulten, så den bliver stående tæt ved bygningen et øjeblik
    v.flyt([vagt.id], 15, 11);
    v.angrib([kat.id], vaerksted.id);
    const foer = vaerksted.liv;
    v.koer(1);
    expect(vaerksted.liv).toBeLessThan(foer);
    expect(ramt(vagt)).toBe(true);
  });

  it('rammer kuglen en flyver, rammes ingen på jorden under den', () => {
    const v = verden();
    v.saetBygning('kanontaarn', 0, 10, 10, true);
    const flyver = skabt(v, 'flyveoegle', 1, 14, 10);
    const under = skabt(v, 'trold', 1, 15, 10);
    v.flyt([flyver.id, under.id], 22, 10);
    v.koer(0.5);
    expect(ramt(flyver)).toBe(true);
    expect(ramt(under)).toBe(false);
  });
});
