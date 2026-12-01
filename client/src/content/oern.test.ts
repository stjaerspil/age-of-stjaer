/**
 * Acceptkrav for fase 6q: ørnen og aben gør det, de gjorde i version 1.
 * - Ørnen griber en fjende på jorden, flyver den et godt stykke væk fra sin egen borg og smider den, så den tager skade.
 *   Imens hænger fjenden i kløerne og kan ikke gøre noget.
 * - Ørnen griber ikke flyvere, jordhajer eller en fjende, en anden ørn har i kløerne. Dem slår den bare.
 * - Fjenden lander på et tern, den kan stå på (aldrig i vandet eller i en bygning), også over en flod.
 * - Dør ørnen undervejs, falder fjenden ned, hvor ørnen var.
 * - Et spil, der gemmes, mens ørnen bærer, fortsætter efter indlæsning.
 * - Aben klatrer over mure: den går den lige vej hen over fjendens og egne mure, hvor en ridder må gå udenom
 *   eller vælte muren. Vand kan den ikke klatre over.
 */
import { describe, expect, it } from 'vitest';
import { testBane, t } from '../core/testhjaelp';
import { Verden, type Figur } from '../core/verden';
import { katalog } from './index';

const verden = (rows: string[] = []) => new Verden(katalog, testBane(40, rows, [t('borg', 0, 2, 2)], 'sandkasse', { arbejdere: 0 }));
const skabt = (v: Verden, navn: string, hold: 0 | 1 | 2, kol: number, raek: number): Figur => v.skab(navn, hold, kol, raek)!;
const afstand = (f: Figur, x: number, y: number) => Math.hypot(f.x - x, f.y - y);

describe('Fase 6q: ørnen og aben', () => {
  it('ørnen griber en trold, flyver den væk fra borgen og smider den', () => {
    const v = verden();
    const oern = skabt(v, 'oern', 0, 10, 10);
    const trold = skabt(v, 'trold', 1, 12, 12);
    v.staaStille(trold, 2);
    v.tagHaendelser();
    v.angrib([oern.id], trold.id);
    let grebet = false;
    let stille = true;
    for (let i = 0; i < 200; i++) {
      v.trin();
      if (v.holdtAf(trold)) {
        grebet = true;
        if (trold.ordre.t === 'angrib') stille = false;
        expect(afstand(trold, oern.x, oern.y)).toBeLessThan(0.01);
      }
      if (grebet && !v.holdtAf(trold)) break;
    }
    expect(grebet).toBe(true);
    expect(stille).toBe(true);
    // borgen står i (2, 2): trolden er nu meget længere væk fra den
    expect(afstand(trold, 3.5, 3.5)).toBeGreaterThan(Math.hypot(12.5 - 3.5, 12.5 - 3.5) + 6);
    expect(trold.liv).toBeLessThan(trold.maksLiv);
    expect(v.kanBetraede(trold, Math.floor(trold.x), Math.floor(trold.y))).toBe(true);
    expect(trold.ur.hoejde ?? 0).toBe(0);
    const h = v.tagHaendelser();
    expect(h.some((x) => x.t === 'greb' && x.id === oern.id && x.maal === trold.id)).toBe(true);
    expect(h.some((x) => x.t === 'slip' && x.maal === trold.id)).toBe(true);
  });

  it('trolden lander aldrig i vandet', () => {
    // vand fra kolonne 16 til 30: ørnen flyver mod højre, ud over vandet
    const v = verden(Array.from({ length: 40 }, () => '................~~~~~~~~~~~~~~~'));
    const oern = skabt(v, 'oern', 0, 12, 4);
    const trold = skabt(v, 'trold', 1, 14, 4);
    v.staaStille(trold, 2);
    v.angrib([oern.id], trold.id);
    v.koer(20);
    expect(v.holdtAf(trold)).toBe(false);
    expect(v.kanBetraede(trold, Math.floor(trold.x), Math.floor(trold.y))).toBe(true);
  });

  it('over en sø, der er for bred, slippes trolden før søen, ikke midt i den', () => {
    const v = verden(Array.from({ length: 40 }, () => '..............' + '~'.repeat(26)));
    const oern = skabt(v, 'oern', 0, 10, 8);
    const trold = skabt(v, 'trold', 1, 12, 8);
    v.staaStille(trold, 2);
    v.angrib([oern.id], trold.id);
    v.koer(20);
    expect(v.holdtAf(trold)).toBe(false);
    expect(v.kanBetraede(trold, Math.floor(trold.x), Math.floor(trold.y))).toBe(true);
  });

  it('dør fjenden i kløerne, bliver ørnen, hvor den er', () => {
    const v = verden();
    const oern = skabt(v, 'oern', 0, 10, 10);
    const trold = skabt(v, 'trold', 1, 12, 12);
    v.staaStille(trold, 2);
    v.angrib([oern.id], trold.id);
    for (let i = 0; i < 100 && !v.holdtAf(trold); i++) v.trin();
    v.skade(trold, 10000);
    v.koer(0.3);
    expect(oern.ordre.t).not.toBe('gaa');
  });

  it('ørnen griber ikke flyvere eller jordhajer, men slår dem', () => {
    const v = verden();
    const oern = skabt(v, 'oern', 0, 10, 10);
    const drage = skabt(v, 'drage', 1, 11, 10);
    v.staaStille(drage, 30);
    v.angrib([oern.id], drage.id);
    v.koer(3);
    expect(v.holdtAf(drage)).toBe(false);
    expect(drage.liv).toBeLessThan(drage.maksLiv);
  });

  it('dør ørnen undervejs, falder fjenden ned', () => {
    const v = verden();
    const oern = skabt(v, 'oern', 0, 10, 10);
    const trold = skabt(v, 'trold', 1, 12, 12);
    v.staaStille(trold, 2);
    v.angrib([oern.id], trold.id);
    for (let i = 0; i < 100 && !v.holdtAf(trold); i++) v.trin();
    expect(v.holdtAf(trold)).toBe(true);
    v.koer(0.5);
    v.skade(oern, 1000);
    v.koer(0.3);
    expect(v.holdtAf(trold)).toBe(false);
    expect(trold.liv).toBeGreaterThan(0);
    expect(v.kanBetraede(trold, Math.floor(trold.x), Math.floor(trold.y))).toBe(true);
  });

  it('en fjende i kløerne kan ikke få ordrer, og gem og indlæs midt i flugten virker', () => {
    const v = verden();
    const oern = skabt(v, 'oern', 0, 10, 10);
    const trold = skabt(v, 'trold', 1, 12, 12);
    v.staaStille(trold, 2);
    v.angrib([oern.id], trold.id);
    for (let i = 0; i < 100 && !v.holdtAf(trold); i++) v.trin();
    v.flyt([trold.id], 2, 30);
    expect(trold.ordre.t).not.toBe('gaa');
    const v2 = Verden.indlaes(v.gem(), katalog)!;
    const t2 = v2.figurer.find((f) => f.id === trold.id)!;
    expect(v2.holdtAf(t2)).toBe(true);
    v2.koer(15);
    expect(v2.holdtAf(t2)).toBe(false);
    expect(t2.liv).toBeLessThan(t2.maksLiv);
  });

  it('aben klatrer den lige vej over en mur, hvor ridderen må gå udenom', () => {
    const v = verden();
    // en lang mur fra række 0 til 30 i kolonne 15
    for (let r = 0; r <= 30; r++) v.saetBygning('mur', 0, 15, r, true);
    const abe = skabt(v, 'abe', 0, 12, 10);
    const ridder = skabt(v, 'ridder', 0, 12, 12);
    v.flyt([abe.id], 18, 10);
    v.flyt([ridder.id], 18, 12);
    v.koer(4);
    expect(afstand(abe, 18.5, 10.5)).toBeLessThan(0.1);
    expect(afstand(ridder, 18.5, 12.5)).toBeGreaterThan(3);
  });

  it('aben står aldrig inde i en mur', () => {
    const v = verden();
    // en tyk mur, 3 tern bred, med en trold på den anden side
    for (let r = 0; r <= 30; r++) for (let k = 15; k <= 17; k++) v.saetBygning('mur', 0, k, r, true);
    const abe = skabt(v, 'abe', 0, 12, 10);
    const trold = skabt(v, 'trold', 1, 20, 10);
    v.staaStille(trold, 60);
    v.angrib([abe.id], trold.id);
    for (let i = 0; i < 60; i++) {
      v.trin();
      if (abe.sti.length === 0) expect(v.kanBetraede(abe, Math.floor(abe.x), Math.floor(abe.y))).toBe(true);
    }
    expect(trold.liv).toBeLessThan(trold.maksLiv);
    v.flyt([abe.id], 16, 10);
    v.koer(4);
    expect(v.bygningPaa(Math.floor(abe.x), Math.floor(abe.y))).toBeUndefined();
  });

  it('aben kan ikke klatre over vand', () => {
    const v = verden(Array.from({ length: 40 }, () => '..............~~~~'));
    const abe = skabt(v, 'abe', 0, 10, 10);
    v.flyt([abe.id], 22, 10);
    v.koer(10);
    expect(abe.x).toBeLessThan(14);
  });
});
