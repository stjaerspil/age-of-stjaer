import { describe, expect, it } from 'vitest';
import { laesTiled, skrivTiled, type Bane } from './bane';
import { Kort } from './kort';

function lilleBane(): Bane {
  const kort = new Kort(16);
  kort.saet(3, 4, 'skov');
  kort.saet(5, 6, 'guld');
  kort.saet(15, 15, 'vand');
  return {
    kort,
    banetype: 'vaelt-borgen',
    landskab: 'skoven',
    ting: [
      { navn: 'borg', hold: 0, kol: 2, raek: 2 },
      { navn: 'fjendeborg', hold: 1, kol: 12, raek: 11 },
    ],
    tal: { boelger: 4, trae: 100 },
  };
}

describe('Tiled-baner', () => {
  it('skriver og læser en bane uden at miste noget', () => {
    const b = lilleBane();
    const json = JSON.stringify(skrivTiled(b));
    const laest = laesTiled(json);
    expect(laest.fejl).toBeUndefined();
    const igen = laest.bane!;
    expect(igen.kort.stoerrelse).toBe(16);
    expect(igen.kort.hent(3, 4)).toBe('skov');
    expect(igen.kort.hent(5, 6)).toBe('guld');
    expect(igen.kort.hent(15, 15)).toBe('vand');
    expect(igen.kort.optael().graes).toBe(16 * 16 - 3);
    expect(igen.ting).toEqual(b.ting);
    expect(igen.banetype).toBe('vaelt-borgen');
    expect(igen.landskab).toBe('skoven');
    expect(igen.tal).toEqual({ boelger: 4, trae: 100 });
  });

  it('finder terræn ved navn i tilesættet, ikke ved nummer', () => {
    const t = skrivTiled(lilleBane()) as { tilesets: { firstgid: number; tiles: { id: number }[] }[]; layers: { data?: number[] }[] };
    // Byt om på rækkefølgen og flyt firstgid: tallene i laget følger med, terrænet skal være det samme.
    t.tilesets[0].firstgid = 101;
    t.layers[0].data = t.layers[0].data!.map((g) => g + 100);
    const igen = laesTiled(t).bane!;
    expect(igen.kort.hent(3, 4)).toBe('skov');
    expect(igen.kort.hent(0, 0)).toBe('graes');
  });

  it('ignorerer Tileds spejl-bit og læser tomme tern som græs', () => {
    const t = skrivTiled(lilleBane()) as { layers: { data?: number[] }[] };
    const data = t.layers[0].data!;
    data[4 * 16 + 3] = (data[4 * 16 + 3] | 0x80000000) >>> 0;
    data[0] = 0;
    const igen = laesTiled(t).bane!;
    expect(igen.kort.hent(3, 4)).toBe('skov');
    expect(igen.kort.hent(0, 0)).toBe('graes');
  });

  it('læser ting fra et ortogonalt kort og fra rektangler med class', () => {
    const t = skrivTiled(lilleBane()) as Record<string, unknown> & { layers: { objects?: Record<string, unknown>[] }[] };
    t.orientation = 'orthogonal';
    t.layers[1].objects = [{ id: 1, class: 'borg', x: 64 * 3, y: 32 * 5, width: 128, height: 64, properties: [{ name: 'hold', type: 'int', value: 0 }] }];
    const igen = laesTiled(t).bane!;
    expect(igen.ting).toEqual([{ navn: 'borg', hold: 0, kol: 3, raek: 5 }]);
  });

  it('afviser det, der ikke er en bane', () => {
    expect(laesTiled('ikke json').fejl).toEqual([{ kode: 'ikke-json' }]);
    expect(laesTiled('x'.repeat(1_000_001)).fejl).toEqual([{ kode: 'for-stor' }]);
    expect(laesTiled({}).fejl).toEqual([{ kode: 'forkert-format' }]);
    expect(laesTiled(null).fejl).toEqual([{ kode: 'forkert-format' }]);
    const t = skrivTiled(lilleBane()) as Record<string, unknown>;
    expect(laesTiled({ ...t, width: 17 }).fejl).toEqual([{ kode: 'forkert-stoerrelse' }]);
    expect(laesTiled({ ...t, width: 8, height: 8 }).fejl).toEqual([{ kode: 'forkert-stoerrelse' }]);
    expect(laesTiled({ ...t, properties: [] }).fejl).toEqual([{ kode: 'forkert-format' }]);
  });

  it('afviser ukendt terræn og forkert hold', () => {
    const t = skrivTiled(lilleBane()) as { tilesets: { tiles: { properties: { value: string }[] }[] }[]; layers: { data?: number[]; objects?: { properties: { value: number }[] }[] }[] };
    const kopi = JSON.parse(JSON.stringify(t));
    kopi.tilesets[0].tiles[0].properties[0].value = 'slik';
    expect(laesTiled(kopi).fejl![0].kode).toBe('ukendt-terraen');
    const kopi2 = JSON.parse(JSON.stringify(t));
    kopi2.layers[0].data[7] = 99;
    expect(laesTiled(kopi2).fejl).toEqual([{ kode: 'ukendt-terraen', kol: 7, raek: 0 }]);
    const kopi3 = JSON.parse(JSON.stringify(t));
    kopi3.layers[1].objects[0].properties[0].value = 7;
    expect(laesTiled(kopi3).fejl).toEqual([{ kode: 'forkert-hold', ting: 'borg' }]);
  });
});
