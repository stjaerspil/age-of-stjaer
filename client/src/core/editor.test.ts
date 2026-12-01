import { describe, expect, it } from 'vitest';
import { katalog } from '../content';
import { laesTiled } from './bane';
import { BaneEditor, EDITOR_BANETYPER, MAKS_FJENDER, nyBane, status, STOERRELSER } from './editor';
import { aabnBane, validerBane } from './validering';

const ny = (o: Partial<Parameters<typeof nyBane>[0]> = {}) =>
  new BaneEditor(nyBane({ stoerrelse: STOERRELSER.mellem, landskab: 'skoven', banetype: 'vaelt-borgen', froe: 1, ...o }, katalog), katalog);

describe('en ny bane', () => {
  it('kan spilles med det samme i alle størrelser, landskaber og banetyper', () => {
    for (const stoerrelse of Object.values(STOERRELSER)) {
      for (const landskab of katalog.landskaber.keys()) {
        for (const banetype of EDITOR_BANETYPER) {
          for (const froe of [1, 2, 3]) {
            const b = nyBane({ stoerrelse, landskab, banetype, froe }, katalog);
            expect(validerBane(b, katalog), `${stoerrelse} ${landskab} ${banetype} ${froe}`).toEqual([]);
          }
        }
      }
    }
  });

  it('har borgen til venstre og fjenden til højre', () => {
    const e = ny({ banetype: 'hold-stand' });
    expect(e.bane.ting.map((t) => [t.navn, t.hold])).toEqual([
      ['borg', 0],
      ['fjendeport', 1],
    ]);
    expect(e.bane.ting[0].kol).toBeLessThan(e.bane.ting[1].kol);
  });

  it('kan gemmes i Tiled-format, læses igen og startes', () => {
    const e = ny();
    e.saetTitel(0, 'trex');
    e.saetTitel(1, 'kat');
    const tiled = e.tilTiled();
    const l = laesTiled(tiled);
    expect(l.bane?.titel).toEqual(['trex', 'kat']);
    expect(l.bane?.kort.optael()).toEqual(e.bane.kort.optael());
    expect(aabnBane(tiled, katalog).verden).toBeDefined();
  });
});

describe('editoren', () => {
  it('maler med en pensel på 3 x 3 tern, men ikke under bygninger', () => {
    const e = ny();
    const borg = e.bane.ting[0];
    expect(e.mal(20, 5, 'vand')).toHaveLength(9);
    expect(e.bane.kort.hent(21, 6)).toBe('vand');
    // samme terræn igen ændrer intet
    expect(e.mal(20, 5, 'vand')).toEqual([]);
    e.mal(borg.kol, borg.raek, 'vand');
    expect(e.bane.kort.hent(borg.kol, borg.raek)).toBe('graes');
    expect(e.bane.kort.hent(borg.kol - 1, borg.raek - 1)).toBe('vand');
  });

  it('maler ikke terræn, landskabet ikke har', () => {
    expect(ny({ landskab: 'vulkan' }).mal(20, 5, 'vand')).toEqual([]);
    expect(ny().mal(20, 5, 'lava')).toEqual([]);
  });

  it('maler hele vejen mellem to punkter', () => {
    const e = ny();
    e.malLinje([10, 30], [30, 30], 'bjerg');
    for (let k = 10; k <= 30; k++) expect(e.bane.kort.hent(k, 30)).toBe('bjerg');
  });

  it('flytter borgen (der er kun én) og gør jorden under den til græs', () => {
    const e = ny();
    e.mal(41, 41, 'vand');
    expect(e.placer('borg', 40, 40)).toEqual(expect.arrayContaining([[40, 40], [41, 41]]));
    const borge = e.bane.ting.filter((t) => t.navn === 'borg');
    expect(borge).toEqual([{ navn: 'borg', hold: 0, kol: 40, raek: 40 }]);
    expect(e.bane.kort.hent(41, 41)).toBe('graes');
  });

  it('sætter ikke en bygning oven i en anden eller uden for kortet', () => {
    const e = ny();
    const f = e.bane.ting[1];
    expect(e.placer('borg', f.kol + 1, f.raek)).toBeNull();
    expect(e.placer('fjendeborg', e.n - 1, 10)).toBeNull();
  });

  it('tilføjer fjender op til loftet, og fjerner dem igen, men aldrig borgen', () => {
    const e = ny();
    for (let i = 1; i < MAKS_FJENDER; i++) expect(e.placer('fjendeborg', 30, 10 + i * 4)).not.toBeNull();
    expect(e.placer('fjendeborg', 40, 40)).toBeNull();
    expect(e.bane.ting.filter((t) => t.hold === 1)).toHaveLength(MAKS_FJENDER);
    expect(e.fjern(e.tingPaa(30, 14))).toBe(true);
    expect(e.fjern(0)).toBe(false);
    // en fjende kan flyttes
    const i = e.tingPaa(30, 18);
    expect(e.placer('fjendeborg', 50, 50, i)).not.toBeNull();
    expect(e.bane.ting[i]).toMatchObject({ kol: 50, raek: 50 });
  });

  it('skifter fjendens bygning med banetypen', () => {
    const e = ny();
    expect(e.saetBanetype('hold-stand')).toBe(true);
    expect(e.bane.ting[1].navn).toBe('fjendeport');
    expect(e.fejl()).toEqual([]);
    e.saetBanetype('vaelt-borgen');
    expect(e.bane.ting[1].navn).toBe('fjendeborg');
  });

  it('skifter landskab og laver vand om til lava på vulkanen', () => {
    const e = ny();
    e.mal(20, 5, 'vand');
    e.saetLandskab('vulkan');
    expect(e.bane.kort.hent(20, 5)).toBe('lava');
    expect(e.fejl()).toEqual([]);
    e.saetLandskab('skoven');
    expect(e.bane.kort.hent(20, 5)).toBe('vand');
  });

  it('fortryder et skridt ad gangen og fortæller, hvad der skal tegnes igen', () => {
    const e = ny();
    expect(e.fortryd()).toBeNull();
    e.husk();
    e.mal(20, 5, 'vand');
    e.placer('borg', 40, 40);
    e.saetStoerrelse(STOERRELSER.lille, 2);
    expect(e.n).toBe(STOERRELSER.lille);
    expect(e.fortryd()).toEqual({ alt: true });
    expect(e.n).toBe(STOERRELSER.mellem);
    expect(e.fortryd()).toMatchObject({ alt: false });
    expect(e.bane.ting.find((t) => t.navn === 'borg')?.kol).not.toBe(40);
    const a = e.fortryd();
    expect(a?.alt === false && a.tern).toHaveLength(9);
    expect(e.bane.kort.hent(20, 5)).not.toBe('vand');
    expect(e.kanFortryde).toBe(false);
  });

  it('viser, hvad der mangler, som billeder', () => {
    const e = ny();
    expect(e.status()).toEqual({ ok: true, dele: { borg: true, fjende: true, trae: true, guld: true } });
    e.fjern(1);
    expect(e.status()).toMatchObject({ ok: false, dele: { fjende: false, borg: true } });
    // fjenden bag en mur af bjerge
    const m = ny();
    const f = m.bane.ting[1];
    for (let r = 0; r < m.n; r++) m.mal(f.kol - 3, r, 'bjerg');
    expect(m.status()).toMatchObject({ ok: false, dele: { fjende: false }, sted: { kol: f.kol, raek: f.raek } });
    // intet guld
    expect(status([{ kode: 'intet-guld' }], katalog).dele).toEqual({ borg: true, fjende: true, trae: true, guld: false });
    expect(status([{ kode: 'ulovligt-tern', ting: 'borg', kol: 1, raek: 2 }], katalog)).toMatchObject({ dele: { borg: false }, sted: { kol: 1, raek: 2 } });
  });
});

describe('fjendens vej', () => {
  it('går fra fjenden hen til borgen, og findes ikke bag en mur af bjerge', () => {
    const e = ny();
    const vej = e.vej()!;
    const [borg, fjende] = e.bane.ting;
    expect(vej.length).toBeGreaterThan(10);
    expect(Math.abs(vej[0][0] - fjende.kol)).toBeLessThanOrEqual(2);
    const [k, r] = vej.at(-1)!;
    expect(k >= borg.kol - 1 && k <= borg.kol + 2 && r >= borg.raek - 1 && r <= borg.raek + 2).toBe(true);
    for (let rr = 0; rr < e.n; rr++) e.mal(fjende.kol - 3, rr, 'bjerg');
    expect(e.vej()).toBeNull();
  });
});
