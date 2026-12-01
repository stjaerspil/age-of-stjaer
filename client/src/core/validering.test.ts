import { describe, expect, it } from 'vitest';
import { katalog } from '../content';
import { skrivTiled } from './bane';
import { testBane, t } from './testhjaelp';
import { aabnBane, validerBane } from './validering';

const koder = (b: Parameters<typeof validerBane>[0]) => validerBane(b, katalog).map((f) => f.kode);

// Et kort med træ og guld tæt på borgen i (2, 2).
const SKOV = ['', '', '', '', '', '', '.......TT', '......G'];

describe('validerBane', () => {
  it('godkender en lille, rigtig bane af hver type', () => {
    expect(koder(testBane(16, SKOV, [t('borg', 0, 2, 2)], 'sandkasse'))).toEqual([]);
    expect(koder(testBane(16, SKOV, [t('borg', 0, 2, 2), t('fjendeborg', 1, 12, 12)], 'vaelt-borgen'))).toEqual([]);
    expect(koder(testBane(16, SKOV, [t('borg', 0, 2, 2), t('fjendeport', 1, 12, 12)], 'hold-stand'))).toEqual([]);
  });

  it('kræver netop én egen borg', () => {
    expect(koder(testBane(16, SKOV, [], 'sandkasse'))).toEqual(['ingen-borg']);
    expect(koder(testBane(16, SKOV, [t('borg', 0, 2, 2), t('borg', 0, 10, 2)], 'sandkasse'))).toEqual(['flere-borge']);
    // En fjendeborg tæller ikke som egen borg.
    expect(koder(testBane(16, SKOV, [t('fjendeborg', 1, 2, 2)], 'sandkasse'))).toEqual(['ingen-borg']);
  });

  it('kræver mindst én fjende i vælt borgen og hold stand', () => {
    expect(koder(testBane(16, SKOV, [t('borg', 0, 2, 2)], 'vaelt-borgen'))).toEqual(['ingen-fjende']);
    expect(koder(testBane(16, SKOV, [t('borg', 0, 2, 2)], 'hold-stand'))).toEqual(['ingen-fjende']);
    // En fjendeport er ikke en borg, der kan væltes.
    expect(koder(testBane(16, SKOV, [t('borg', 0, 2, 2), t('fjendeport', 1, 12, 12)], 'vaelt-borgen'))).toEqual(['ingen-fjende']);
  });

  it('kræver, at fjenderne kan gå hen til borgen', () => {
    // En flod hele vejen på tværs uden vadested.
    const rows = [...SKOV, '', '~~~~~~~~~~~~~~~~'];
    const fejl = validerBane(testBane(16, rows, [t('borg', 0, 2, 2), t('fjendeport', 1, 12, 12)], 'hold-stand'), katalog);
    expect(fejl).toEqual([{ kode: 'fjende-kan-ikke-naa', kol: 12, raek: 12, ting: 'fjendeport' }]);
    // Med et vadested kan de.
    const med = [...SKOV, '', '~~~~~~~=~~~~~~~~'];
    expect(koder(testBane(16, med, [t('borg', 0, 2, 2), t('fjendeport', 1, 12, 12)], 'hold-stand'))).toEqual([]);
  });

  it('kræver træ og guld inden for rækkevidde af borgen', () => {
    expect(koder(testBane(16, ['', '', '', '', '', '', '.......TT'], [t('borg', 0, 2, 2)], 'sandkasse'))).toEqual(['intet-guld']);
    expect(koder(testBane(16, ['', '', '', '', '', '', '......G'], [t('borg', 0, 2, 2)], 'sandkasse'))).toEqual(['intet-trae']);
    // Guld bag en mur af bjerge tæller ikke.
    const lukket = ['', '', '', '', '', '', '.......TT', '', '', '', '^^^^^^^^^^^^^^^^', '', '', '', 'G'];
    expect(koder(testBane(16, lukket, [t('borg', 0, 2, 2)], 'sandkasse'))).toEqual(['intet-guld']);
    // Guld for langt væk tæller heller ikke.
    const langt = testBane(64, ['', '', '', '', '', '.......TT'], [t('borg', 0, 2, 2)], 'sandkasse');
    langt.kort.saet(60, 60, 'guld');
    expect(koder(langt)).toEqual(['intet-guld']);
  });

  it('kræver, at bygninger står på lovlige tern inden for kortet og ikke oven i hinanden', () => {
    const rows = [...SKOV, '', '', '', '', '...~'];
    expect(validerBane(testBane(16, rows, [t('borg', 0, 2, 2), t('kaserne', 0, 2, 11)]), katalog)).toEqual([{ kode: 'ulovligt-tern', kol: 3, raek: 12, ting: 'kaserne' }]);
    expect(koder(testBane(16, SKOV, [t('borg', 0, 2, 2), t('kaserne', 0, 15, 2)]))).toEqual(['uden-for-kortet']);
    expect(koder(testBane(16, SKOV, [t('borg', 0, 2, 2), t('hus', 0, 3, 3)]))).toEqual(['oven-i-hinanden']);
    expect(koder(testBane(16, SKOV, [t('borg', 0, 2, 2), t('drage', 1, 9, 9)]))).toEqual(['ukendt-ting']);
    // Figurer kan ikke stå i en bane, kun bygninger.
    expect(koder(testBane(16, SKOV, [t('borg', 0, 2, 2), t('ridder', 0, 9, 9)]))).toEqual(['ukendt-ting']);
  });

  it('kender banetype, landskab og landskabets terræn', () => {
    const b = testBane(16, SKOV, [t('borg', 0, 2, 2)], 'fodbold');
    expect(koder(b)).toEqual(['ukendt-banetype']);
    expect(koder({ ...b, banetype: 'sandkasse', landskab: 'maanen' })).toEqual(['ukendt-landskab']);
    // Lava hører ikke til i skoven.
    expect(koder(testBane(16, [...SKOV, 'L'], [t('borg', 0, 2, 2)]))).toEqual(['terraen-passer-ikke']);
  });
});

describe('aabnBane', () => {
  it('starter en god bane og nægter at starte en ødelagt', () => {
    const god = skrivTiled(testBane(16, SKOV, [t('borg', 0, 2, 2), t('fjendeborg', 1, 12, 12)], 'vaelt-borgen'));
    const aaben = aabnBane(JSON.stringify(god), katalog);
    expect(aaben.fejl).toBeUndefined();
    expect(aaben.verden!.bygninger.map((b) => b.navn)).toEqual(['borg', 'fjendeborg']);
    expect(aaben.verden!.figurer.filter((f) => f.navn === 'arbejder')).toHaveLength(3);

    const daarlig = skrivTiled(testBane(16, SKOV, [t('fjendeborg', 1, 12, 12)], 'vaelt-borgen'));
    expect(aabnBane(daarlig, katalog)).toEqual({ fejl: [{ kode: 'ingen-borg' }] });
    expect(aabnBane('{', katalog)).toEqual({ fejl: [{ kode: 'ikke-json' }] });
  });
});

describe('validerBane: huller fundet i review', () => {
  it('borg, fjendeborg og fjendeport må kun stå på deres eget hold', () => {
    expect(koder(testBane(16, SKOV, [t('borg', 0, 2, 2), t('fjendeport', 0, 12, 12)]))).toEqual(['forkert-hold']);
    expect(koder(testBane(16, SKOV, [t('fjendeborg', 0, 2, 2)]))).toEqual(['forkert-hold']);
    expect(koder(testBane(16, SKOV, [t('borg', 1, 2, 2)]))).toEqual(['forkert-hold']);
  });

  it('en fjendeport, der ikke kan væltes, spærrer vejen gennem et hul i bjergene', () => {
    // Bjerge på tværs med et hul på 2 tern (kol 7 og 8), og en fjendeport i hullet.
    const rows = [...SKOV, '', '', '^^^^^^^..^^^^^^^', '^^^^^^^..^^^^^^^'];
    expect(koder(testBane(16, rows, [t('borg', 0, 2, 2), t('fjendeport', 1, 12, 14)], 'hold-stand'))).toEqual([]);
    expect(koder(testBane(16, rows, [t('borg', 0, 2, 2), t('fjendeport', 1, 12, 14), t('fjendeport', 1, 7, 10)], 'hold-stand'))).toEqual(['fjende-kan-ikke-naa', 'fjende-kan-ikke-naa']);
    // En mur på fjendens hold spærrer også, men en mur på spillerens hold kan fjenden vælte.
    expect(koder(testBane(16, rows, [t('borg', 0, 2, 2), t('fjendeport', 1, 12, 14), t('mur', 1, 7, 10), t('mur', 1, 8, 10)], 'hold-stand'))).toEqual(['fjende-kan-ikke-naa']);
    expect(koder(testBane(16, rows, [t('borg', 0, 2, 2), t('fjendeport', 1, 12, 14), t('mur', 0, 7, 10), t('mur', 0, 8, 10)], 'hold-stand'))).toEqual([]);
  });

  it('en lille lomme af græs ved fjendeporten narrer hverken valideringen eller spillet', () => {
    // Porten står i (10, 10) til (11, 11). Det første tern, figurer før kom ud på, er (9, 12): et græstern omgivet af vand.
    const rows = [...SKOV, '', '', '', '.........~', '........~.~~~~~~', '........~~~~~~~~'];
    const bane = testBane(16, rows, [t('borg', 0, 2, 2), t('fjendeport', 1, 10, 10)], 'hold-stand');
    expect(bane.kort.hent(9, 12)).toBe('graes');
    expect(koder(bane)).toEqual([]);
    const v = aabnBane(skrivTiled(bane), katalog).verden!;
    v.koer(200);
    for (const f of v.figurer.filter((x) => x.hold === 1)) expect([Math.floor(f.x), Math.floor(f.y)]).not.toEqual([9, 12]);
    expect(v.figurer.filter((x) => x.hold === 1).length + v.tagHaendelser().filter((h) => h.t === 'puf').length).toBeGreaterThan(0);
  });

  it('banen får ikke lov at bede om flere arbejdere eller mere træ og guld end grænsen', () => {
    const json = skrivTiled(testBane(16, SKOV, [t('borg', 0, 2, 2)], 'sandkasse', { arbejdere: 1e9, trae: -1e308, guld: 1e12 }));
    const v = aabnBane(json, katalog).verden!;
    expect(v.figurer).toHaveLength(10);
    expect(v.ressourcer(0)).toEqual({ trae: 0, guld: 5000 });
  });
});
