import { describe, expect, it } from 'vitest';
import { gemEgenBane, gemKladde, hentEgenBane, hentEgneBaner, hentKladde, sletEgenBane } from './egnebaner';
import { memoryStore, type KeyValueStore } from './profil';

describe('egne baner på iPad’en', () => {
  it('gemmer altid en ny bane, nyeste først', () => {
    const s = memoryStore();
    const a = gemEgenBane(s, null, '{"a":1}', 1000)!;
    const b = gemEgenBane(s, null, '{"b":2}', 2000)!;
    expect(a.id).not.toBe(b.id);
    expect(hentEgneBaner(s, null).map((x) => x.id)).toEqual([b.id, a.id]);
    expect(hentEgenBane(s, null, a.id)).toBe('{"a":1}');
  });

  it('gemmer ikke den samme bane to gange i træk', () => {
    const s = memoryStore();
    const a = gemEgenBane(s, null, '{"a":1}', 1000)!;
    expect(gemEgenBane(s, null, '{"a":1}', 2000)).toEqual(a);
    expect(hentEgneBaner(s, null)).toHaveLength(1);
  });

  it('holder hver profil for sig', () => {
    const s = memoryStore();
    gemEgenBane(s, 'abc-123', '{}', 1);
    expect(hentEgneBaner(s, null)).toEqual([]);
    expect(hentEgneBaner(s, 'abc-123')).toHaveLength(1);
  });

  it('sletter en bane', () => {
    const s = memoryStore();
    const a = gemEgenBane(s, null, '{"a":1}', 1)!;
    sletEgenBane(s, null, a.id);
    expect(hentEgneBaner(s, null)).toEqual([]);
    expect(hentEgenBane(s, null, a.id)).toBeNull();
  });

  it('giver null, når lageret er fuldt, og efterlader intet halvt', () => {
    const fuld: KeyValueStore = { ...memoryStore(), setItem: () => { throw new Error('fuldt'); } };
    expect(gemEgenBane(fuld, null, '{}', 1)).toBeNull();
    expect(gemKladde(fuld, null, '{}')).toBe(false);
  });

  it('springer forkerte poster over', () => {
    const s = memoryStore();
    s.setItem('aos:gaest:egne-baner', JSON.stringify([{ id: '../x', tid: 1 }, { id: 'ok1', tid: 2 }, 'skrald']));
    expect(hentEgneBaner(s, null)).toEqual([{ id: 'ok1', tid: 2 }]);
    s.setItem('aos:gaest:egne-baner', 'ikke json');
    expect(hentEgneBaner(s, null)).toEqual([]);
  });

  it('husker kladden', () => {
    const s = memoryStore();
    expect(hentKladde(s, null)).toBeNull();
    gemKladde(s, null, '{"k":1}');
    expect(hentKladde(s, null)).toBe('{"k":1}');
  });
});
