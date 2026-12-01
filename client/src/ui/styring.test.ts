import { describe, expect, it } from 'vitest';
import { katalog } from '../content';
import { testBane, t } from '../core/testhjaelp';
import { Verden, type Figur } from '../core/verden';
import { tileToScreen } from '../render/iso';
import { bygningsBoks, fodpunkt, Styring } from './styring';

/** En sandkasse på 24 x 24 med borgen i (2, 2), skov i (12, 3) og guld i (12, 5). */
function spil(ting = [t('borg', 0, 2, 2)]): { v: Verden; s: Styring } {
  const v = new Verden(katalog, testBane(24, ['', '', '', '............T', '', '............G'], ting, 'sandkasse', { arbejdere: 0 }));
  return { v, s: new Styring(v) };
}
/** Midt på figurens krop, hvor en finger rammer den. */
const krop = (f: Figur) => {
  const p = fodpunkt(f);
  return [p.x, p.y - 25] as const;
};
/** Midt på et tern. */
const tern = (k: number, r: number) => {
  const p = tileToScreen(k, r);
  return [p.x, p.y] as const;
};

describe('Styring: tryk på kortet', () => {
  it('tryk på egen figur vælger den, og tryk på jorden sender den derhen', () => {
    const { v, s } = spil();
    const r = v.skab('ridder', 0, 8, 8)!;
    expect(s.tryk(...krop(r))).toEqual({ t: 'valgt', id: r.id });
    expect(s.valgt).toEqual([r.id]);
    expect(s.tryk(...tern(15, 15))).toEqual({ t: 'sendt', kol: 15, raek: 15 });
    expect(r.ordre).toMatchObject({ t: 'gaa', kol: 15, raek: 15 });
    v.koer(20);
    expect([Math.floor(r.x), Math.floor(r.y)]).toEqual([15, 15]);
    expect(s.valgt, 'figuren er stadig valgt').toEqual([r.id]);
  });

  it('tryk på en fjende angriber den med de valgte soldater', () => {
    const { v, s } = spil();
    const r = v.skab('ridder', 0, 8, 8)!;
    const f = v.skab('trold', 1, 12, 12)!;
    s.tryk(...krop(r));
    expect(s.tryk(...krop(f))).toEqual({ t: 'angrib', id: f.id });
    expect(r.ordre).toMatchObject({ t: 'angrib', maal: f.id });
    expect(s.valgt, 'fjenden bliver ikke valgt').toEqual([r.id]);
  });

  it('tryk på kæmpetroldens hoved eller krone angriber den', () => {
    const { v, s } = spil();
    const r = v.skab('ridder', 0, 8, 8)!;
    const k = v.skab('kaempetrold', 1, 14, 14)!;
    s.tryk(...krop(r));
    const p = fodpunkt(k);
    // hovedet sidder ca. 85 og kronen ca. 105 punkter over fødderne
    expect(s.tryk(p.x, p.y - 85)).toMatchObject({ t: 'angrib', id: k.id });
    s.tryk(...krop(r));
    expect(s.tryk(p.x + 5, p.y - 105)).toMatchObject({ t: 'angrib', id: k.id });
  });

  it('en fjende kan ikke vælges, og uden soldater sker der intet', () => {
    const { v, s } = spil();
    const f = v.skab('trold', 1, 12, 12)!;
    expect(s.tryk(...krop(f))).toEqual({ t: 'intet' });
    expect(s.valgt).toEqual([]);
  });

  it('arbejdere sendt til skov eller guld henter det', () => {
    const { v, s } = spil();
    const a = v.skab('arbejder', 0, 8, 4)!;
    s.tryk(...krop(a));
    expect(s.tryk(...tern(12, 3))).toEqual({ t: 'saml', kol: 12, raek: 3 });
    expect(a.ordre).toMatchObject({ t: 'saml', kol: 12, raek: 3 });
    s.tryk(...tern(12, 5));
    expect(a.ordre).toMatchObject({ t: 'saml', kol: 12, raek: 5 });
  });

  it('tryk på egen bygning vælger den, og tryk på jorden fravælger den', () => {
    const { v, s } = spil();
    const borg = v.bygninger[0];
    expect(s.tryk(...tern(3, 3))).toEqual({ t: 'valgt', id: borg.id });
    expect(s.valgtBygning).toBe(borg.id);
    expect(s.tryk(...tern(15, 15))).toEqual({ t: 'fravalgt' });
    expect(s.valgtBygning).toBeNull();
  });

  it('borgens tårne og tag kan også rammes, ikke kun grunden', () => {
    const { v, s } = spil();
    const borg = v.bygninger[0];
    const k = bygningsBoks(borg);
    expect(s.find((k.venstre + k.hoejre) / 2, k.top + 10)).toBe(borg);
  });

  it('arbejdere sendt til et fundament hjælper med at bygge', () => {
    const { v, s } = spil();
    const a = v.skab('arbejder', 0, 8, 8)!;
    const b = v.saetBygning('hus', 0, 10, 10, false)!;
    s.tryk(...krop(a));
    expect(s.tryk(...tern(10, 10))).toEqual({ t: 'byg', id: b.id });
    expect(a.ordre).toMatchObject({ t: 'byg', maal: b.id });
  });

  it('døde figurer forsvinder fra valget og fra grupperne', () => {
    const { v, s } = spil();
    const r = v.skab('ridder', 0, 8, 8)!;
    s.tryk(...krop(r));
    s.gruppe(0);
    r.liv = 0;
    v.trin();
    s.ryd();
    expect(s.valgt).toEqual([]);
    expect(s.grupper[0]).toEqual([]);
  });
});

describe('Styring: ALLE og grupper', () => {
  it('ALLE vælger alle soldater, men ikke arbejderne', () => {
    const { v, s } = spil();
    const r1 = v.skab('ridder', 0, 8, 8)!;
    const r2 = v.skab('bueskytte', 0, 9, 8)!;
    v.skab('arbejder', 0, 10, 8);
    v.skab('trold', 1, 20, 20);
    expect(s.alle()).toBe(2);
    expect(s.valgt.sort()).toEqual([r1.id, r2.id].sort());
  });

  it('ALLE uden soldater vælger arbejderne', () => {
    const { v, s } = spil();
    const a = v.skab('arbejder', 0, 10, 8)!;
    expect(s.alle()).toBe(1);
    expect(s.valgt).toEqual([a.id]);
  });

  it('en tom gruppe gemmer valget, og en fuld gruppe vælger det igen', () => {
    const { v, s } = spil();
    const r1 = v.skab('ridder', 0, 8, 8)!;
    const r2 = v.skab('ridder', 0, 9, 8)!;
    expect(s.gruppe(1), 'intet valgt: intet gemt').toBe('intet');
    s.alle();
    expect(s.gruppe(1)).toBe('gemt');
    s.tryk(...krop(r1));
    expect(s.valgt).toEqual([r1.id]);
    expect(s.gruppe(1)).toBe('valgt');
    expect(s.valgt.sort()).toEqual([r1.id, r2.id].sort());
    expect(s.flestAf(s.grupper[1])).toBe('ridder');
  });

  it('hold på en fuld gruppe for at gemme et nyt valg i den', () => {
    const { v, s } = spil();
    const r1 = v.skab('ridder', 0, 8, 8)!;
    const b = v.skab('bueskytte', 0, 9, 8)!;
    s.tryk(...krop(r1));
    s.gruppe(0);
    s.tryk(...krop(b));
    expect(s.gemGruppe(0)).toBe(true);
    expect(s.grupper[0]).toEqual([b.id]);
  });
});

describe('Styring: byggeri', () => {
  it('grunden lægges under fingeren, og en 2x2-bygning midt under den', () => {
    const { s } = spil();
    expect(s.grund('hus', ...tern(10, 10))).toEqual([10, 10]);
    const p = tileToScreen(10.5, 10.5);
    expect(s.grund('kaserne', p.x, p.y)).toEqual([10, 10]);
  });

  it('skyggen er grøn på græs og rød på skov, på andre bygninger og uden råd', () => {
    const { v, s } = spil();
    expect(s.kanBygge('hus', 10, 10)).toBe(true);
    expect(s.kanBygge('hus', 12, 3), 'skov').toBe(false);
    expect(s.kanBygge('hus', 2, 2), 'borgen står der').toBe(false);
    v.t.ressourcer[0] = { trae: 0, guld: 0 };
    expect(s.kanBygge('hus', 10, 10), 'ingen råd').toBe(false);
  });

  it('byg sender en arbejder, og huset bliver færdigt', () => {
    const { v, s } = spil();
    v.skab('arbejder', 0, 6, 6);
    const b = s.byg('hus', 10, 10);
    expect(typeof b).toBe('object');
    v.koer(40);
    expect(v.bygningPaa(10, 10)?.faerdig).toBe(true);
  });

  it('en trukket linje går tern for tern, også på skrå', () => {
    expect(Styring.linje([0, 0], [3, 0])).toEqual([[0, 0], [1, 0], [2, 0], [3, 0]]);
    expect(Styring.linje([0, 0], [2, 2])).toEqual([[0, 0], [1, 1], [2, 2]]);
    expect(Styring.linje([5, 5], [5, 5])).toEqual([[5, 5]]);
  });

  it('en trukket mur er rød, hvor der ikke er plads eller råd, og bygges af én arbejder', () => {
    const { v, s } = spil();
    v.t.ressourcer[0] = { trae: 30, guld: 0 };
    const skygge = s.linjeSkygge('mur', Styring.linje([10, 3], [14, 3]));
    expect(skygge.map((t) => t.ok), 'skov i (12, 3), og råd til tre').toEqual([true, true, false, true, false]);
    const a = v.skab('arbejder', 0, 8, 8)!;
    v.t.ressourcer[0] = { trae: 100, guld: 0 };
    expect(s.bygLinje('mur', Styring.linje([8, 10], [12, 10]))).toBe(5);
    expect(v.figurer.filter((f) => f.ordre.t === 'byg')).toEqual([a]);
    v.koer(90);
    expect([8, 9, 10, 11, 12].every((k) => v.bygningPaa(k, 10)?.faerdig)).toBe(true);
  });

  it('arbejderen begynder i den ende af muren, der er nærmest', () => {
    const { v, s } = spil();
    const a = v.skab('arbejder', 0, 8, 10)!;
    v.t.ressourcer[0] = { trae: 100, guld: 0 };
    expect(s.bygLinje('mur', Styring.linje([16, 10], [10, 10]))).toBe(7);
    expect(a.ordre).toMatchObject({ t: 'byg', maal: v.bygningPaa(10, 10)!.id });
  });

  it('en voldgrav trækkes som en mur', () => {
    const { v, s } = spil();
    v.skab('arbejder', 0, 8, 8);
    expect(s.bygLinje('voldgrav', Styring.linje([8, 12], [10, 12]))).toBe(3);
  });

  it('en valgt bygning kan fjernes, men ikke borgen', () => {
    const { v, s } = spil();
    const hus = v.saetBygning('hus', 0, 10, 10, true)!;
    s.valgtBygning = v.bygninger[0].id;
    expect(s.kanFjernes()).toBe(false);
    expect(s.fjern()).toBe(false);
    s.valgtBygning = hus.id;
    expect(s.kanFjernes()).toBe(true);
    expect(s.fjern()).toBe(true);
    v.trin();
    expect(v.bygningPaa(10, 10)).toBeUndefined();
  });
});
