/**
 * Acceptkrav for fase 6m: kæmpetrolden, fjendens boss fra designudkastet.
 * - I "hold stand" med mindst 3 bølger kommer der én kæmpetrold med den sidste bølge, og ikke før.
 * - Med færre bølger kommer den ikke, og heller ikke på "let" (de er for de mindste).
 * - Borgen med to tårne kan klare en kæmpetrold alene på "normal".
 * - Kæmpetrolden kan rammes med fingeren på hele kroppen, også hovedet og kronen (se styring.test.ts).
 * - Kæmpetrolden er langt stærkere end en trold: mere liv og hårdere slag, især mod bygninger, men langsommere.
 * - Spilleren kan ikke lave den.
 */
import { describe, expect, it } from 'vitest';
import { testBane, t } from '../core/testhjaelp';
import { Verden, type Haendelse } from '../core/verden';
import { katalog } from './index';

const holdStand = (boelger: number, svaerhed: 'let' | 'normal' | 'svaer' = 'normal') =>
  new Verden(katalog, testBane(40, [], [t('borg', 0, 2, 2), t('fjendeport', 1, 34, 34)], 'hold-stand', { arbejdere: 0, boelger }), { svaerhed });

/** Kør banen og saml, hvilken bølge hver kæmpetrold kom med. Fjenderne holdes stille, så borgen ikke falder. */
function kaemper(v: Verden, sekunder: number): number[] {
  const med: number[] = [];
  let boelge = 0;
  for (let s = 0; s < sekunder; s++) {
    v.koer(1);
    for (const f of v.figurer) if (f.hold === 1) v.staaStille(f, 2);
    const h = v.tagHaendelser() as Haendelse[];
    // bølgens hændelse kommer efter de figurer, den har lavet
    for (const x of h) if (x.t === 'boelge') boelge = x.nr;
    for (const x of h) if (x.t === 'lavet' && x.navn === 'kaempetrold') med.push(boelge);
  }
  return med;
}

describe('Fase 6m: kæmpetrolden', () => {
  it('kommer med den sidste af 3 bølger, og kun én', () => {
    // normal: første bølge efter 90 s, så hvert 60. sekund; tredje bølge efter 210 s
    const v = holdStand(3);
    const lavet = kaemper(v, 200);
    expect(lavet).toEqual([]);
    expect(kaemper(v, 30)).toEqual([3]);
  });

  it('kommer ikke på en kort bane med 2 bølger', () => {
    const v = holdStand(2);
    expect(kaemper(v, 200)).toEqual([]);
  });

  it('kommer ikke på "let"', () => {
    const v = holdStand(3, 'let');
    // let: første bølge efter 120 s, så hvert 75. sekund; tredje bølge efter 270 s
    expect(kaemper(v, 280)).toEqual([]);
  });

  it('borgen med to tårne kan klare en kæmpetrold alene på "normal"', () => {
    const v = holdStand(3);
    v.saetBygning('taarn', 0, 5, 3, true);
    v.saetBygning('taarn', 0, 3, 5, true);
    const borg = v.bygninger.find((b) => b.navn === 'borg')!;
    const k = v.skab('kaempetrold', 1, 12, 12)!;
    v.angrib([k.id], borg.id);
    v.koer(120);
    expect(v.ting(k.id)).toBeUndefined();
    expect(v.bygninger).toContain(borg);
  });

  it('er langt stærkere end en trold, men langsommere', () => {
    const k = katalog.figurer.get('kaempetrold')!;
    const tr = katalog.figurer.get('trold')!;
    const ek = katalog.egenskaber('kaempetrold').angreb!;
    const et = katalog.egenskaber('trold').angreb!;
    expect(k.liv).toBeGreaterThanOrEqual(3 * tr.liv);
    expect(ek.skade * ek.modBygning).toBeGreaterThan(1.5 * et.skade * et.modBygning);
    expect(k.fart).toBeLessThan(tr.fart);
  });

  it('spilleren kan ikke lave den', () => {
    for (const b of katalog.bygninger.values()) {
      if (b.kunHold === 'fjende' || !b.kanBygges) continue;
      expect(katalog.egenskaber(b.navn).laver).not.toContain('kaempetrold');
    }
  });
});
