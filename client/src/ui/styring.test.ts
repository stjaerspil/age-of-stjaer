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
