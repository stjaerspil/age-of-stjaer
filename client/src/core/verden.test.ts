import { describe, expect, it } from 'vitest';
import { INDHOLD, katalog } from '../content';
import { Katalog, type BygningsData, type FigurData } from './indhold';
import { testBane, t } from './testhjaelp';
import { Verden, type Bygning, type Figur } from './verden';

/** En sandkasse på 24 x 24 med borgen i (2, 2), skov og guld tæt på, og ingen arbejdere fra start. */
function sandkasse(rows: string[] = [], ting = [t('borg', 0, 2, 2)], tal: Record<string, number> = {}, k: Katalog = katalog): Verden {
  return new Verden(k, testBane(24, rows, ting, 'sandkasse', { arbejdere: 0, ...tal }));
}
const skabt = (v: Verden, navn: string, hold: 0 | 1 | 2, kol: number, raek: number): Figur => v.skab(navn, hold, kol, raek)!;
const bygning = (v: Verden, navn: string): Bygning => v.bygninger.find((b) => b.navn === navn)!;

describe('Ressourcer', () => {
  it('en arbejder henter træ og bærer det hjem til borgen', () => {
    const v = sandkasse(['', '', '', '', '', '', '', '........T']);
    const a = skabt(v, 'arbejder', 0, 5, 5);
    const foer = v.ressourcer(0).trae;
    v.saml([a.id], 8, 7);
    v.koer(30);
    expect(v.ressourcer(0).trae).toBeGreaterThanOrEqual(foer + 20);
    expect(v.tagHaendelser().some((h) => h.t === 'aflever' && h.ressource === 'trae')).toBe(true);
  });

  it('et tomt tern bliver til græs, og arbejderen finder det næste', () => {
    const v = sandkasse(['', '', '', '', '', '', '', '........GG']);
    v.t.rest[7 * 24 + 8] = 10;
    const a = skabt(v, 'arbejder', 0, 6, 6);
    v.saml([a.id], 8, 7);
    v.koer(40);
    expect(v.kort.hent(8, 7)).toBe('graes');
    expect(v.rest(9, 7)).toBeLessThan(400);
    expect(v.ressourcer(0).guld).toBeGreaterThan(150 + 10);
  });

  it('møllen giver træ og guld af sig selv', () => {
    const v = sandkasse();
    v.saetBygning('moelle', 0, 10, 10, true);
    const foer = { ...v.ressourcer(0) };
    v.koer(20);
    expect(v.ressourcer(0).trae).toBe(foer.trae + 15);
    expect(v.ressourcer(0).guld).toBe(foer.guld + 15);
  });
});

describe('Byggeri', () => {
  it('betaler, lægger et fundament og sender den nærmeste arbejder', () => {
    const v = sandkasse();
    const a = skabt(v, 'arbejder', 0, 6, 6);
    const svar = v.byg(0, 'hus', 8, 8);
    expect(typeof svar).toBe('object');
    const hus = svar as Bygning;
    expect(hus.faerdig).toBe(false);
    expect(v.ressourcer(0).trae).toBe(200 - 50);
    expect(a.ordre).toMatchObject({ t: 'byg', maal: hus.id });
    expect(v.befolkning(0).plads).toBe(6);
    v.koer(15);
    expect(hus.faerdig).toBe(true);
    expect(hus.liv).toBe(hus.maksLiv);
    expect(v.befolkning(0).plads).toBe(11);
    expect(a.ordre.t).toBe('hvil');
  });

  it('går tilbage til at samle efter byggeriet', () => {
    const v = sandkasse(['', '', '', '', '', '', '', '........T']);
    const a = skabt(v, 'arbejder', 0, 6, 6);
    v.saml([a.id], 8, 7);
    v.koer(1);
    v.byg(0, 'mur', 10, 10);
    v.koer(10);
    expect(a.ordre.t === 'saml' || a.ordre.t === 'aflever').toBe(true);
  });

  it('siger nej, når der ikke er plads eller råd, og til ting man ikke kan bygge', () => {
    const v = sandkasse(['', '', '', '', '', '', '', '', '', '', '..........~']);
    expect(v.byg(0, 'kaserne', 2, 2)).toBe('ikke-plads');
    expect(v.byg(0, 'kaserne', 9, 9)).toBe('ikke-plads'); // vand i (10, 10)
    expect(v.byg(0, 'kaserne', 23, 5)).toBe('ikke-plads'); // uden for kortet
    expect(v.byg(0, 'borg', 12, 12)).toBe('kan-ikke-bygges');
    expect(v.byg(0, 'slot', 12, 12)).toBe('ukendt');
    v.t.ressourcer[0].trae = 10;
    expect(v.byg(0, 'kaserne', 12, 12)).toBe('for-dyr');
    expect(v.ressourcer(0).trae).toBe(10);
  });

  it('flytter figurer, der står hvor bygningen kommer', () => {
    const v = sandkasse();
    const a = skabt(v, 'arbejder', 0, 12, 12);
    v.byg(0, 'kaserne', 12, 12, []);
    expect(v.bygningPaa(Math.floor(a.x), Math.floor(a.y))).toBeUndefined();
  });

  it('fjerner en bygning og giver halvdelen af prisen igen, men borgen kan ikke fjernes', () => {
    const v = sandkasse();
    const k = v.saetBygning('kaserne', 0, 10, 10, true)!;
    const foer = v.ressourcer(0).trae;
    expect(v.fjern(k.id)).toBe(true);
    expect(v.ressourcer(0).trae).toBe(foer + 60);
    expect(v.bygningPaa(10, 10)).toBeUndefined();
    expect(v.fjern(bygning(v, 'borg').id)).toBe(false);
  });
});

describe('Figurer', () => {
  it('borgen laver en arbejder, når der er råd og plads', () => {
    const v = sandkasse();
    const borg = bygning(v, 'borg');
    expect(v.traen(borg.id, 'arbejder')).toBe('ok');
    expect(v.ressourcer(0).guld).toBe(100);
    expect(v.befolkning(0).brugt).toBe(1);
    v.koer(5.9);
    expect(v.figurer).toHaveLength(0);
    v.koer(0.2);
    expect(v.figurer.map((f) => f.navn)).toEqual(['arbejder']);
    expect(v.traen(borg.id, 'ridder')).toBe('kan-ikke');
  });

  it('siger nej uden plads, uden råd og med fuld kø', () => {
    const v = sandkasse([], [t('borg', 0, 2, 2)], { guld: 10000 });
    const borg = bygning(v, 'borg');
    for (let i = 0; i < 5; i++) expect(v.traen(borg.id, 'arbejder')).toBe('ok');
    expect(v.traen(borg.id, 'arbejder')).toBe('koe-fuld');
    const fuld = sandkasse([], [t('borg', 0, 2, 2)], { guld: 10000 });
    for (let i = 0; i < 6; i++) skabt(fuld, 'arbejder', 0, 10 + i, 10);
    expect(fuld.traen(bygning(fuld, 'borg').id, 'arbejder')).toBe('ingen-plads'); // borgen har 6 pladser
    const fattig = sandkasse([], [t('borg', 0, 2, 2)], { guld: 0 });
    expect(fattig.traen(bygning(fattig, 'borg').id, 'arbejder')).toBe('for-dyr');
  });

  it('går til et tern ad en vej uden om vand', () => {
    const rows = ['', '', '', '', '', '', '', '', '', '', '~~~~~~~~~~~~~~~~~~~~.~~~'];
    const v = sandkasse(rows);
    const r = skabt(v, 'ridder', 0, 5, 5);
    v.flyt([r.id], 5, 15);
    v.koer(30);
    expect([Math.floor(r.x), Math.floor(r.y)]).toEqual([5, 15]);
    expect(r.ordre.t).toBe('hvil');
  });

  it('kan ikke gå over vand uden vadested, men flyvende figurer kan', () => {
    const fugl: FigurData = { navn: 'testfugl', liv: 10, fart: 3, pris: { trae: 0, guld: 0 }, traeningstid: 1, evner: { flyver: {} } };
    const k = new Katalog({ ...INDHOLD, figurer: [...INDHOLD.figurer, fugl] });
    const rows = ['', '', '', '', '', '', '', '', '', '', '~~~~~~~~~~~~~~~~~~~~~~~~'];
    const v = sandkasse(rows, undefined, {}, k);
    const r = skabt(v, 'ridder', 0, 5, 5);
    const f = skabt(v, 'testfugl', 0, 6, 5);
    v.flyt([r.id], 5, 15);
    v.flyt([f.id], 6, 15);
    v.koer(20);
    expect(Math.floor(r.y)).toBeLessThan(10);
    expect([Math.floor(f.x), Math.floor(f.y)]).toEqual([6, 15]);
  });

  it('flere figurer fordeles på ternene omkring målet', () => {
    const v = sandkasse();
    const ids = [0, 1, 2, 3].map((i) => skabt(v, 'ridder', 0, 5 + i, 5).id);
    v.flyt(ids, 15, 15);
    v.koer(20);
    const tern = new Set(v.figurer.map((f) => `${Math.floor(f.x)},${Math.floor(f.y)}`));
    expect(tern.size).toBe(4);
  });
});

describe('Kamp', () => {
  it('en ridder angriber en fjende, den ser, og fjenden siger puf', () => {
    const v = sandkasse();
    const r = skabt(v, 'ridder', 0, 10, 10);
    const f = skabt(v, 'fjenderidder', 1, 14, 10);
    f.liv = 30;
    v.koer(10);
    expect(v.ting(f.id)).toBeUndefined();
    expect(v.tagHaendelser().some((h) => h.t === 'puf' && h.id === f.id)).toBe(true);
    expect(r.liv).toBeGreaterThan(0);
  });

  it('en bueskytte skyder på afstand', () => {
    const v = sandkasse();
    const b = skabt(v, 'bueskytte', 0, 10, 10);
    const f = skabt(v, 'trold', 1, 13, 10);
    v.koer(0.3);
    expect(f.liv).toBeLessThan(f.maksLiv);
    expect(Math.floor(b.x)).toBe(10);
  });

  it('et tårn skyder på fjender inden for rækkevidde, ikke længere væk', () => {
    const v = sandkasse();
    v.saetBygning('taarn', 0, 15, 15, true);
    const naer = skabt(v, 'trold', 1, 18, 15);
    const fjern = skabt(v, 'trold', 1, 22, 22);
    v.koer(1.1);
    expect(naer.liv).toBeLessThan(naer.maksLiv);
    expect(fjern.liv).toBe(fjern.maksLiv);
  });

  it('fjender vælter en mur, der står i vejen, og går videre mod borgen', () => {
    // Borgen i (2, 2) er lukket inde af en mur.
    const v = sandkasse();
    for (let i = 0; i <= 6; i++) for (const [k, r] of [[i, 6], [6, i]]) v.saetBygning('mur', 0, k, r, true);
    const borg = bygning(v, 'borg');
    const trold = skabt(v, 'trold', 1, 12, 12);
    v.angrib([trold.id], borg.id);
    v.koer(8);
    expect(trold.ordre).toMatchObject({ t: 'angrib', derefter: { t: 'angrib', maal: borg.id } });
    v.koer(60);
    expect(v.bygninger.filter((b) => b.navn === 'mur').length).toBeLessThan(13);
    expect(borg.liv).toBeLessThan(borg.maksLiv);
  });

  it('en arbejder kan ikke gå gennem en mur', () => {
    const v = sandkasse();
    for (let i = 0; i <= 6; i++) for (const [k, r] of [[i, 6], [6, i]]) v.saetBygning('mur', 0, k, r, true);
    const a = skabt(v, 'arbejder', 0, 12, 12);
    v.flyt([a.id], 1, 1);
    v.koer(20);
    expect(a.ordre.t).toBe('hvil');
    expect(a.x).toBeGreaterThan(6);
  });

  it('en fjendeport kan ikke væltes, og ingen spilder tiden på den', () => {
    const v = sandkasse([], [t('borg', 0, 2, 2), t('fjendeport', 1, 14, 14)]);
    const port = bygning(v, 'fjendeport');
    v.skade(port, 1000);
    expect(port.liv).toBe(0);
    expect(v.bygninger).toContain(port);
    const r = skabt(v, 'ridder', 0, 13, 13);
    v.koer(3);
    expect(r.ordre.t).toBe('hvil');
  });

  it('heler sårede figurer i nærheden', () => {
    const hospital: BygningsData = { navn: 'testhospital', stoerrelse: 2, liv: 100, pris: { trae: 1, guld: 0 }, byggetid: 1, kanBygges: true, evner: { heler: { styrke: 5, raekkevidde: 3, pause: 1 } } };
    const k = new Katalog({ ...INDHOLD, bygninger: [...INDHOLD.bygninger, hospital] });
    const v = sandkasse([], undefined, {}, k);
    v.saetBygning('testhospital', 0, 10, 10, true);
    const r = skabt(v, 'ridder', 0, 12, 11);
    r.liv = 50;
    v.koer(3);
    expect(r.liv).toBe(65);
  });
});

describe('Gem og indlæs', () => {
  function midtISpillet(): Verden {
    const v = new Verden(katalog, testBane(24, ['', '', '', '', '', '', '', '........TT', '.......G'], [t('borg', 0, 2, 2), t('fjendeport', 1, 20, 20)], 'hold-stand'), { froe: 9 });
    const arb = v.figurer.map((f) => f.id);
    v.saml(arb.slice(0, 2), 8, 7);
    v.saml(arb.slice(2), 7, 8);
    v.byg(0, 'kaserne', 10, 2);
    v.koer(95);
    return v;
  }

  it('fortsætter præcis som før efter gem og indlæs', () => {
    const a = midtISpillet();
    const gemt = a.gem();
    const b = Verden.indlaes(gemt, katalog)!;
    expect(b).not.toBeNull();
    expect(b.gem()).toBe(gemt);
    a.koer(60);
    b.koer(60);
    expect(b.gem()).toBe(a.gem());
    expect(a.figurer.some((f) => f.hold === 1) || a.t.banetype.nr !== 0).toBe(true);
  });

  it('samme frø giver samme spil', () => {
    expect(midtISpillet().gem()).toBe(midtISpillet().gem());
  });

  it('springer ting over, der ikke findes mere, og afviser ødelagte gemte spil', () => {
    const v = midtISpillet();
    const g = JSON.parse(v.gem());
    g.t.figurer[0].navn = 'forsvundet-dyr';
    g.t.bygninger.push({ ...g.t.bygninger[0], id: 999, navn: 'forsvundet-hus', kol: 15, raek: 15 });
    const igen = Verden.indlaes(JSON.stringify(g), katalog)!;
    expect(igen.figurer).toHaveLength(v.figurer.length - 1);
    expect(igen.bygninger.map((b) => b.navn)).toEqual(v.bygninger.map((b) => b.navn));
    igen.koer(10);
    expect(Verden.indlaes('{', katalog)).toBeNull();
    expect(Verden.indlaes(JSON.stringify({ ...g, version: 99 }), katalog)).toBeNull();
    expect(Verden.indlaes(JSON.stringify({ ...g, banetype: 'fodbold' }), katalog)).toBeNull();
    expect(Verden.indlaes(JSON.stringify({ ...g, terraen: 'abc' }), katalog)).toBeNull();
  });
});

describe('Rettelser fra review', () => {
  it('figurer, der ikke kan nå en fjende på en ø, får ikke spillet til at hænge', () => {
    const rows = ['', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '~~~', '~.~', '~~~'];
    const v = new Verden(katalog, testBane(128, rows, [t('borg', 0, 60, 60)], 'sandkasse', { arbejdere: 0 }));
    skabt(v, 'trold', 1, 1, 20);
    for (let i = 0; i < 30; i++) skabt(v, 'ridder', 0, 1 + (i % 6), 13 + Math.floor(i / 6));
    const start = performance.now();
    v.koer(10);
    expect(performance.now() - start).toBeLessThan(400);
  });

  it('arbejderen finder nyt træ ved det gamle sted, når ternet er tømt mens den var hjemme', () => {
    const rows = ['', '', '', '', '', '', '...................TTTTT', '...................TTTTT'];
    const v = sandkasse(rows, [t('borg', 0, 3, 4)]);
    const a = [0, 1, 2].map((i) => skabt(v, 'arbejder', 0, 6, 3 + i));
    for (const f of a) {
      v.saml([f.id], 19, 6);
      v.koer(3);
    }
    v.koer(120);
    for (const f of a) expect(f.ordre.t).not.toBe('hvil');
  });

  it('banens kort ændres ikke, når skoven fældes', () => {
    const bane = testBane(24, ['', '', '', '', '', '', '', '........T'], [t('borg', 0, 2, 2)], 'sandkasse', { arbejdere: 0 });
    const v = new Verden(katalog, bane);
    v.t.rest[7 * 24 + 8] = 5;
    v.saml([skabt(v, 'arbejder', 0, 6, 6).id], 8, 7);
    v.koer(20);
    expect(v.kort.hent(8, 7)).toBe('graes');
    expect(bane.kort.hent(8, 7)).toBe('skov');
  });
});

describe('Rettelser fra review 2', () => {
  it('en ridder, der har opgivet en fjende på en ø, forsvarer sig stadig mod andre', () => {
    // Langt fra borgen, så borgen ikke skyder med.
    const rows = ['', '', '', '', '', '', '', '', '', '', '...............~~~~~', '...............~~.~~', '...............~~~~~'];
    const v = sandkasse(rows);
    skabt(v, 'trold', 1, 17, 11);
    const r = skabt(v, 'ridder', 0, 17, 6);
    v.koer(0.3);
    expect(r.ordre.t).toBe('hvil'); // trolden kan ikke nås
    const fjende = skabt(v, 'fjenderidder', 1, 18, 6);
    v.koer(1.5);
    expect(fjende.liv).toBeLessThan(fjende.maksLiv);
    expect(r.liv).toBeGreaterThan(0);
  });

  function portMedLomme(): Verden {
    const rows: string[] = [];
    for (let r = 0; r < 19; r++) {
      const row = [...'.'.repeat(24)];
      if (r === 11) for (let k = 12; k <= 18; k++) row[k] = '~';
      if (r >= 12 && r <= 17) [row[11], row[18]] = ['~', '~'];
      if (r === 18) for (let k = 11; k <= 18; k++) row[k] = '~';
      rows.push(row.join(''));
    }
    rows[6] = '.......TT' + rows[6].slice(9);
    rows[7] = '......G' + rows[7].slice(7);
    // Fjendeporten står i (10, 10) til (11, 11). Ved siden af ligger en lukket lomme på 36 tern bag vand.
    return new Verden(katalog, testBane(24, rows, [t('borg', 0, 2, 2), t('fjendeport', 1, 10, 10)], 'hold-stand', { arbejdere: 0, guld: 5000, trae: 5000 }));
  }
  const iLommen = (f: Figur) => Math.floor(f.x) >= 12 && Math.floor(f.y) >= 12 && Math.floor(f.x) <= 17 && Math.floor(f.y) <= 17;

  it('fjender kommer ikke ud i et lukket område, selv om spilleren bygger mure ved porten', () => {
    const v = portMedLomme();
    expect(v.kort.hent(12, 12)).toBe('graes');
    v.byg(0, 'mur', 9, 12, []);
    v.byg(0, 'mur', 10, 12, []);
    v.koer(200);
    for (const f of v.figurer.filter((x) => x.hold === 1)) expect(iLommen(f)).toBe(false);
    const borg = bygning(v, 'borg');
    expect(!borg || borg.liv < borg.maksLiv).toBe(true);
  });

  it('heller ikke når spilleren murer porten helt inde', () => {
    const v = portMedLomme();
    for (let r = 8; r <= 13; r++) for (let k = 8; k <= 13; k++) if (!(k >= 12 && r >= 12) && v.kanPlacere('mur', k, r)) v.saetBygning('mur', 0, k, r, true);
    v.koer(120);
    const fjender = v.figurer.filter((x) => x.hold === 1);
    expect(fjender.length).toBeGreaterThan(0);
    for (const f of fjender) expect(iLommen(f)).toBe(false);
  });

  it('mange riddere bag egne mure med flere trolde udenfor får ikke spillet til at hakke', () => {
    const v = new Verden(katalog, testBane(128, [], [t('borg', 0, 60, 60)], 'sandkasse', { arbejdere: 0 }));
    for (let i = 20; i <= 110; i++) for (const [k, r] of [[i, 20], [i, 110], [20, i], [110, i]]) v.saetBygning('mur', 0, k, r, true);
    for (let i = 0; i < 40; i++) skabt(v, 'ridder', 0, 22 + (i % 4), 40 + Math.floor(i / 4));
    for (let i = 0; i < 4; i++) skabt(v, 'trold', 1, 19, 42 + 2 * i);
    v.koer(1);
    const start = performance.now();
    v.koer(5);
    expect(performance.now() - start).toBeLessThan(400);
  });

  it('en ridder, der får besked på at angribe en fjende langt væk, går hele vejen', () => {
    const v = new Verden(katalog, testBane(128, [], [t('borg', 0, 2, 2)], 'sandkasse', { arbejdere: 0 }));
    const r = skabt(v, 'ridder', 0, 10, 60);
    const f = skabt(v, 'fjenderidder', 1, 120, 60);
    f.liv = 5;
    v.angrib([r.id], f.id);
    v.koer(80);
    expect(v.ting(f.id)).toBeUndefined();
  });

  it('en fjende på vej mod borgen sidder ikke fast ved en spillerfigur på den anden side af en flod', () => {
    const rows = ['', '', '', '', '', '', '', '', '', '', '', '', '~'.repeat(24)];
    const v = new Verden(katalog, testBane(24, rows, [t('borg', 0, 2, 2)], 'sandkasse', { arbejdere: 0 }));
    const borg = bygning(v, 'borg');
    skabt(v, 'ridder', 0, 14, 13);
    const f = skabt(v, 'fjenderidder', 1, 14, 11);
    v.angrib([f.id], borg.id);
    v.koer(30);
    expect(borg.liv).toBeLessThan(borg.maksLiv);
  });
});

describe('Mure i en lang række', () => {
  it('én arbejder bygger alle fundamenterne i en mur, det ene efter det andet', () => {
    const v = sandkasse();
    const a = skabt(v, 'arbejder', 0, 8, 8);
    const mure = [10, 11, 12, 13].map((k) => v.byg(0, 'mur', k, 10, [a.id]) as Bygning);
    expect(mure.every((m) => typeof m === 'object')).toBe(true);
    v.koer(60);
    expect(mure.every((m) => m.faerdig)).toBe(true);
  });

  it('arbejderen går tilbage til træet bagefter', () => {
    const v = sandkasse(['', '', '', '', '', '', '', '........T']);
    const a = skabt(v, 'arbejder', 0, 6, 6);
    v.saml([a.id], 8, 7);
    v.byg(0, 'mur', 10, 10, [a.id]);
    v.byg(0, 'mur', 11, 10, [a.id]);
    v.koer(30);
    expect(['saml', 'aflever']).toContain(a.ordre.t);
  });
});

describe('Arbejderne går selv i gang (som i Borgvogterne)', () => {
  const rows = ['', '', '', '', '', '', '', '........TT', '........TT', '', '..GG', '..GG'];
  const samler = (v: Verden, f: Figur): string | null => (f.ordre.t === 'saml' ? v.kort.hent(f.ordre.kol, f.ordre.raek) : null);

  it('de tre arbejdere fra start går efter træ, guld og træ, og begge dele kommer hjem', () => {
    const v = sandkasse(rows, undefined, { arbejdere: 3 });
    const foer = { ...v.ressourcer(0) };
    expect(v.figurer.map((f) => samler(v, f))).toEqual(['skov', 'guld', 'skov']);
    v.koer(60);
    expect(v.ressourcer(0).trae).toBeGreaterThan(foer.trae);
    expect(v.ressourcer(0).guld).toBeGreaterThan(foer.guld);
  });

  it('en ny arbejder fra borgen tager det, færrest henter', () => {
    const v = sandkasse(rows, undefined, { arbejdere: 3, trae: 500, guld: 500 });
    expect(v.traen(bygning(v, 'borg').id, 'arbejder')).toBe('ok');
    v.koer(30);
    const arbejdere = v.figurer.filter((f) => f.navn === 'arbejder');
    expect(arbejdere).toHaveLength(4);
    expect(arbejdere[3].ordre.t === 'saml' || arbejdere[3].ordre.t === 'aflever').toBe(true);
    expect(arbejdere[3].ur.samler, 'to hentede træ og en guld: den nye tager guld').toBe(1);
  });

  it('uden den ene slags tages den anden, og uden noget af det bliver arbejderen stående', () => {
    const kunTrae = sandkasse(['', '', '', '', '', '', '', '........TT'], undefined, { arbejdere: 3 });
    expect(kunTrae.figurer.map((f) => samler(kunTrae, f))).toEqual(['skov', 'skov', 'skov']);
    const intet = sandkasse([], undefined, { arbejdere: 3 });
    expect(intet.figurer.every((f) => f.ordre.t === 'hvil')).toBe(true);
  });

  it('efter et byggeri finder en ledig arbejder selv træ eller guld', () => {
    const v = sandkasse(rows, undefined, { trae: 500, guld: 500 });
    const a = skabt(v, 'arbejder', 0, 6, 3);
    expect(a.ordre.t, 'en arbejder sat direkte på kortet står stille').toBe('hvil');
    expect(typeof v.byg(0, 'hus', 8, 3, [a.id])).toBe('object');
    v.koer(60);
    expect(bygning(v, 'hus').faerdig).toBe(true);
    expect(a.ordre.t === 'saml' || a.ordre.t === 'aflever').toBe(true);
  });

  it('fjendens figurer går ikke selv i gang, og spillerens soldater gør heller ikke', () => {
    const v = sandkasse(rows, undefined, { arbejdere: 0 });
    const fjende = skabt(v, 'arbejder', 1, 6, 6);
    const ridder = skabt(v, 'ridder', 0, 6, 5);
    expect(v.selvSaml(fjende)).toBe(false);
    expect(v.selvSaml(ridder)).toBe(false);
    expect(fjende.ordre.t).toBe('hvil');
  });

  it('gemt og indlæst spiller arbejderne videre på samme måde', () => {
    const a = sandkasse(rows, undefined, { arbejdere: 3 });
    a.koer(20);
    const b = Verden.indlaes(a.gem(), katalog)!;
    a.koer(40);
    b.koer(40);
    expect(b.ressourcer(0)).toEqual(a.ressourcer(0));
  });
});
