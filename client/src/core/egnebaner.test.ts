import { describe, expect, it } from 'vitest';
import { flytGaestBaner, gemEgenBane, gemKladde, hentEgenBane, hentEgneBaner, hentKladde, kladdeGemt, nyKladde, redKladde, sletEgenBane } from './egnebaner';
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
    s.setItem('stjaer:aos:gaest:egne-baner', JSON.stringify([{ id: '../x', tid: 1 }, { id: 'ok1', tid: 2 }, 'skrald']));
    expect(hentEgneBaner(s, null)).toEqual([{ id: 'ok1', tid: 2 }]);
    s.setItem('stjaer:aos:gaest:egne-baner', 'ikke json');
    expect(hentEgneBaner(s, null)).toEqual([]);
  });

  it('husker kladden', () => {
    const s = memoryStore();
    expect(hentKladde(s, null)).toBeNull();
    gemKladde(s, null, '{"k":1}');
    expect(hentKladde(s, null)).toBe('{"k":1}');
  });
});

describe('kladden går ikke tabt (fase 10)', () => {
  it('en ændret kladde gemmes som ny bane, før en anden bane rettes', () => {
    const s = memoryStore();
    const gemt = gemEgenBane(s, null, '{"gemt":1}', 1000)!;
    nyKladde(s, null, '{"ny":1}');
    gemKladde(s, null, '{"ny":2}'); // barnet har tegnet
    const reddet = redKladde(s, null, 2000)!;
    expect(reddet.id).not.toBe(gemt.id);
    expect(hentEgenBane(s, null, reddet.id)).toBe('{"ny":2}');
    expect(hentEgneBaner(s, null)).toHaveLength(2);
    // den er reddet: et tryk mere på ret gemmer den ikke igen
    expect(redKladde(s, null, 3000)).toBeNull();
  });

  it('en kladde, der ikke er ændret, gemmes ikke', () => {
    const s = memoryStore();
    nyKladde(s, null, '{"ny":1}');
    gemKladde(s, null, '{"ny":1}'); // gemt igen uden ændring (fx når siden lægges i baggrunden)
    expect(redKladde(s, null, 1)).toBeNull();
    expect(hentEgneBaner(s, null)).toEqual([]);
  });

  it('en kladde, der er gemt med GEM, gemmes ikke igen', () => {
    const s = memoryStore();
    nyKladde(s, null, '{"a":1}');
    gemKladde(s, null, '{"a":2}');
    gemEgenBane(s, null, '{"a":2}', 1);
    kladdeGemt(s, null);
    expect(redKladde(s, null, 2)).toBeNull();
    expect(hentEgneBaner(s, null)).toHaveLength(1);
  });

  it('flytter gæstens baner og kladde til profilen ved login', () => {
    const s = memoryStore();
    const a = gemEgenBane(s, null, '{"a":1}', 1000)!;
    const b = gemEgenBane(s, null, '{"b":1}', 2000)!;
    gemKladde(s, null, '{"k":1}');
    expect(flytGaestBaner(s, 'abc-123')).toBe(2);
    expect(hentEgneBaner(s, null)).toEqual([]);
    expect(hentKladde(s, null)).toBeNull();
    expect(hentEgneBaner(s, 'abc-123').map((x) => x.id)).toEqual([b.id, a.id]);
    expect(hentEgenBane(s, 'abc-123', a.id)).toBe('{"a":1}');
    expect(hentKladde(s, 'abc-123')).toBe('{"k":1}');
    // profilens egen kladde overskrives ikke
    gemKladde(s, null, '{"k":2}');
    flytGaestBaner(s, 'abc-123');
    expect(hentKladde(s, 'abc-123')).toBe('{"k":1}');
  });

  it('gemmer gæstens ændrede kladde som en bane, når profilen har sin egen kladde, og sletter intet, der ikke er flyttet', () => {
    const s = memoryStore();
    nyKladde(s, 'abc-123', '{"profil":1}');
    nyKladde(s, null, '{"g":1}');
    gemKladde(s, null, '{"g":2}');
    flytGaestBaner(s, 'abc-123');
    expect(hentKladde(s, 'abc-123')).toBe('{"profil":1}');
    expect(hentEgneBaner(s, 'abc-123').map((b) => hentEgenBane(s, 'abc-123', b.id))).toEqual(['{"g":2}']);
    // fuldt lager: gæstens baner bliver liggende
    const t = memoryStore();
    const a = gemEgenBane(t, null, '{"a":1}', 1)!;
    const fuld = { ...t, setItem: () => { throw new Error('fuldt'); } };
    expect(flytGaestBaner(fuld, 'abc-123')).toBe(0);
    expect(hentEgneBaner(t, null).map((b) => b.id)).toEqual([a.id]);
  });
});
