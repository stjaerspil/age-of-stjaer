/**
 * Acceptkrav for fase 6n: markedspladsen fra designudkastet.
 * - Markedspladsen kan bygges (2 x 2).
 * - Med en færdig markedsplads kan spilleren bytte 50 træ til 30 guld, og 50 guld til 30 træ.
 * - Uden en færdig markedsplads, eller uden nok at give, sker der intet.
 * - En æselkaravane kommer forbi en færdig markedsplads hvert 90. sekund med en gave på 20 træ og 20 guld
 *   (en hændelse, som spillet viser med et æsel).
 * - Menuen viser to byttekanpper, når markedspladsen er valgt (se e2e "fase 6n").
 */
import { describe, expect, it } from 'vitest';
import { testBane, t } from '../core/testhjaelp';
import { Verden } from '../core/verden';
import { katalog } from './index';

const verden = () => new Verden(katalog, testBane(24, [], [t('borg', 0, 2, 2)], 'sandkasse', { arbejdere: 0, trae: 0, guld: 0 }));
const r = (v: Verden) => ({ ...v.ressourcer(0) });

describe('Fase 6n: markedspladsen', () => {
  it('markedspladsen kan bygges', () => {
    const d = katalog.bygninger.get('markedsplads')!;
    expect(d.kanBygges).toBe(true);
    expect(d.stoerrelse).toBe(2);
    const v = verden();
    v.giv(0, { trae: 500, guld: 500 });
    expect(v.saetBygning('markedsplads', 0, 12, 12, false)).not.toBeNull();
  });

  it('bytter 50 træ til 30 guld og 50 guld til 30 træ', () => {
    const v = verden();
    v.saetBygning('markedsplads', 0, 12, 12, true);
    v.giv(0, { trae: 100, guld: 0 });
    expect(v.handel(0, 'trae')).toBe(true);
    expect(r(v)).toEqual({ trae: 50, guld: 30 });
    v.giv(0, { guld: 20 });
    expect(v.handel(0, 'guld')).toBe(true);
    expect(r(v)).toEqual({ trae: 80, guld: 0 });
  });

  it('uden færdig markedsplads eller uden nok at give sker der intet', () => {
    const v = verden();
    v.giv(0, { trae: 100, guld: 100 });
    expect(v.handel(0, 'trae')).toBe(false);
    v.saetBygning('markedsplads', 0, 12, 12, false);
    expect(v.handel(0, 'trae')).toBe(false);
    expect(r(v)).toEqual({ trae: 100, guld: 100 });

    const v2 = verden();
    v2.saetBygning('markedsplads', 0, 12, 12, true);
    v2.giv(0, { trae: 49 });
    expect(v2.handel(0, 'trae')).toBe(false);
    expect(r(v2)).toEqual({ trae: 49, guld: 0 });
  });

  it('æselkaravanen kommer med en gave hvert 90. sekund', () => {
    const v = verden();
    const m = v.saetBygning('markedsplads', 0, 12, 12, true)!;
    v.tagHaendelser();
    v.koer(89);
    expect(r(v)).toEqual({ trae: 0, guld: 0 });
    v.koer(2);
    expect(r(v)).toEqual({ trae: 20, guld: 20 });
    expect(v.tagHaendelser().filter((h) => h.t === 'karavane')).toEqual([{ t: 'karavane', id: m.id, trae: 20, guld: 20 }]);
    v.koer(90);
    expect(r(v)).toEqual({ trae: 40, guld: 40 });
  });

  it('en markedsplads, der ikke er færdig, får ingen karavane', () => {
    const v = verden();
    v.giv(0, { trae: 500, guld: 500 });
    v.saetBygning('markedsplads', 0, 12, 12, false);
    const foer = r(v);
    v.koer(100);
    expect(r(v)).toEqual(foer);
  });

  it('det kan gemmes og indlæses midt imellem to karavaner', () => {
    const v = verden();
    v.saetBygning('markedsplads', 0, 12, 12, true);
    v.koer(60);
    const igen = Verden.indlaes(v.gem(), katalog)!;
    igen.koer(31);
    expect(igen.ressourcer(0)).toEqual({ trae: 20, guld: 20 });
  });
});
