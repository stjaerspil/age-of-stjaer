import { describe, expect, it } from 'vitest';
import { erAaben, gemFremskridt, gemSpil, hentFremskridt, hentGemtSpil, sletGemtSpil, stjernerFor, vundet } from './fremskridt';
import { memoryStore, storageKey } from './profil';

describe('Fremskridt', () => {
  it('stjerner efter sværhedsgrad: let 1, normal 2, svær 3', () => {
    expect([stjernerFor('let'), stjernerFor('normal'), stjernerFor('svaer')]).toEqual([1, 2, 3]);
  });

  it('husker de bedste stjerner pr. bane', () => {
    let f = hentFremskridt(memoryStore(), null);
    f = vundet(f, 'a', 'normal');
    f = vundet(f, 'a', 'let');
    expect(f.stjerner.a).toBe(2);
    f = vundet(f, 'a', 'svaer');
    expect(f.stjerner.a).toBe(3);
  });

  it('den første bane er åben, de næste åbner, når banen før har en stjerne', () => {
    const baner = ['a', 'b', 'c'];
    let f = hentFremskridt(memoryStore(), null);
    expect([0, 1, 2].map((i) => erAaben(f, baner, i))).toEqual([true, false, false]);
    f = vundet(f, 'a', 'let');
    expect([0, 1, 2].map((i) => erAaben(f, baner, i))).toEqual([true, true, false]);
  });

  it('gemmes pr. profil og overlever en ødelagt værdi', () => {
    const s = memoryStore();
    gemFremskridt(s, 'abc-1', vundet({ stjerner: {}, svaerhed: 'svaer' }, 'a', 'svaer'));
    expect(hentFremskridt(s, 'abc-1')).toEqual({ stjerner: { a: 3 }, svaerhed: 'svaer' });
    expect(hentFremskridt(s, null)).toEqual({ stjerner: {}, svaerhed: 'normal' });
    s.setItem(storageKey('abc-1', 'fremskridt'), '{"stjerner":{"a":7,"b":1},"svaerhed":"umulig"}');
    expect(hentFremskridt(s, 'abc-1')).toEqual({ stjerner: { b: 1 }, svaerhed: 'normal' });
    s.setItem(storageKey('abc-1', 'fremskridt'), 'ikke json');
    expect(hentFremskridt(s, 'abc-1')).toEqual({ stjerner: {}, svaerhed: 'normal' });
  });

  it('ét gemt spil, som kan slettes', () => {
    const s = memoryStore();
    expect(hentGemtSpil(s, null)).toBeNull();
    gemSpil(s, null, { bane: 'a', spil: '{}' });
    expect(hentGemtSpil(s, null)).toEqual({ bane: 'a', spil: '{}' });
    expect(hentGemtSpil(s, 'abc')).toBeNull();
    sletGemtSpil(s, null);
    expect(hentGemtSpil(s, null)).toBeNull();
    s.setItem(storageKey(null, 'gemt-spil'), '{"bane":3}');
    expect(hentGemtSpil(s, null)).toBeNull();
  });
});
