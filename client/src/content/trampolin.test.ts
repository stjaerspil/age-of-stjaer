/**
 * Acceptkrav for fase 6o: trampolinen fra designudkastet.
 * - Trampolinen kan bygges.
 * - Sender spilleren en figur over på den anden side af en flod, den ikke kan gå over, går den hen til en
 *   trampolin og bliver skudt over floden, så den når frem. Uden trampolin bliver den stående.
 * - Det samme gælder over egne mure: en figur inde bag mure kommer ud ved at hoppe.
 * - Et angreb på en fjende på den anden side af vandet virker også: soldaten hopper over og slår.
 * - Figuren lander aldrig på en lille ø midt i floden, hvor den ville blive stående.
 * - Trampolinen skyder kun et stykke (raekkevidde). Er der for langt, hoppes der ikke.
 * - Under hoppet er figuren oppe i luften (så spillet kan tegne den), og der kommer en hændelse til lyden.
 * - En trampolin, der ikke er færdig, eller som er fjendens, bruges ikke.
 * - Figurer, der selv finder fjender (uden at spilleren har bedt dem), hopper ikke.
 * - En figur i luften kan ikke få en ny ordre (den ville ellers blive stående midt i floden).
 * - Et spil, der gemmes midt i et hop, fortsætter hoppet efter indlæsning.
 */
import { describe, expect, it } from 'vitest';
import { testBane, t } from '../core/testhjaelp';
import { Verden, type Figur } from '../core/verden';
import { katalog } from './index';

/** En flod (lodret) fra kolonne 14 til 17 over hele kortet. */
const flod = (): string[] => Array.from({ length: 32 }, () => '..............~~~~');
const verden = (rows: string[] = flod()) => new Verden(katalog, testBane(32, rows, [t('borg', 0, 2, 2)], 'sandkasse', { arbejdere: 0 }));
const skabt = (v: Verden, navn: string, hold: 0 | 1 | 2, kol: number, raek: number): Figur => v.skab(navn, hold, kol, raek)!;
const ved = (f: Figur, kol: number, raek: number, maks = 1.5) => Math.hypot(f.x - kol - 0.5, f.y - raek - 0.5) <= maks;

describe('Fase 6o: trampolinen', () => {
  it('trampolinen kan bygges', () => {
    const d = katalog.bygninger.get('trampolin')!;
    expect(d.kanBygges).toBe(true);
    expect(d.stoerrelse).toBe(1);
    const v = verden();
    v.giv(0, { trae: 500, guld: 500 });
    expect(v.saetBygning('trampolin', 0, 10, 10, false)).not.toBeNull();
  });

  it('uden trampolin kommer ridderen ikke over floden', () => {
    const v = verden();
    const ridder = skabt(v, 'ridder', 0, 8, 12);
    v.flyt([ridder.id], 22, 12);
    v.koer(20);
    expect(ridder.x).toBeLessThan(14);
    expect(ridder.ordre.t).toBe('hvil');
  });

  it('med trampolin hopper ridderen over floden og når frem', () => {
    const v = verden();
    const tr = v.saetBygning('trampolin', 0, 12, 14, true)!;
    const ridder = skabt(v, 'ridder', 0, 8, 12);
    v.tagHaendelser();
    v.flyt([ridder.id], 22, 12);
    let hoejest = 0;
    let hop = false;
    for (let i = 0; i < 300 && !ved(ridder, 22, 12, 0.1); i++) {
      v.trin();
      hoejest = Math.max(hoejest, ridder.ur.hoejde ?? 0);
      if (v.tagHaendelser().some((h) => h.t === 'hop' && h.id === ridder.id && h.trampolin === tr.id)) hop = true;
    }
    expect(hop).toBe(true);
    expect(hoejest).toBeGreaterThan(1);
    expect(ved(ridder, 22, 12, 0.1)).toBe(true);
    expect(ridder.ur.hoejde ?? 0).toBe(0);
  });

  it('ridderen hopper ud fra en ring af egne mure', () => {
    const v = verden([]);
    for (let k = 8; k <= 14; k++) for (const r of [8, 14]) v.saetBygning('mur', 0, k, r, true);
    for (let r = 9; r <= 13; r++) for (const k of [8, 14]) v.saetBygning('mur', 0, k, r, true);
    v.saetBygning('trampolin', 0, 11, 11, true);
    const ridder = skabt(v, 'ridder', 0, 10, 10);
    v.flyt([ridder.id], 20, 11);
    v.koer(30);
    expect(ved(ridder, 20, 11)).toBe(true);
  });

  it('en soldat hopper over vandet for at angribe en fjende, spilleren peger på', () => {
    const v = verden();
    v.saetBygning('trampolin', 0, 12, 12, true);
    const ridder = skabt(v, 'ridder', 0, 8, 12);
    const trold = skabt(v, 'trold', 1, 21, 12);
    v.staaStille(trold, 60);
    v.angrib([ridder.id], trold.id);
    v.koer(20);
    expect(trold.liv).toBeLessThan(trold.maksLiv);
  });

  it('trampolinen skyder kun et stykke', () => {
    // en flod, der er 14 tern bred, er for bred
    const v = verden(Array.from({ length: 32 }, () => '......~~~~~~~~~~~~~~'));
    v.saetBygning('trampolin', 0, 4, 12, true);
    const ridder = skabt(v, 'ridder', 0, 2, 12);
    v.flyt([ridder.id], 25, 12);
    v.koer(20);
    expect(ridder.x).toBeLessThan(6);
    expect(ridder.ordre.t).toBe('hvil');
  });

  it('figuren lander ikke på en lille ø midt i en for bred flod', () => {
    const rows = Array.from({ length: 32 }, (_, r) => (r === 12 ? '..............~~~~.~~~~~~~' : '..............~~~~~~~~~~~~'));
    const v = verden(rows);
    v.saetBygning('trampolin', 0, 12, 12, true);
    const ridder = skabt(v, 'ridder', 0, 8, 12);
    v.flyt([ridder.id], 28, 12);
    v.koer(20);
    expect(ridder.x).toBeLessThan(14);
    expect(ridder.ordre.t).toBe('hvil');
  });

  it('en trampolin, der ikke er færdig, eller som er fjendens, bruges ikke', () => {
    const v = verden();
    v.giv(0, { trae: 500, guld: 500 });
    v.saetBygning('trampolin', 0, 12, 14, false);
    v.saetBygning('trampolin', 1, 12, 10, true);
    const ridder = skabt(v, 'ridder', 0, 8, 12);
    v.flyt([ridder.id], 22, 12);
    v.koer(20);
    expect(ridder.x).toBeLessThan(14);
  });

  it('figurer, der selv finder en fjende, hopper ikke', () => {
    const v = verden();
    v.saetBygning('trampolin', 0, 12, 12, true);
    const ridder = skabt(v, 'ridder', 0, 11, 9);
    skabt(v, 'trold', 1, 16 + 2, 9);
    v.koer(10);
    expect(ridder.x).toBeLessThan(14);
  });

  it('en figur i luften kan ikke få en ny ordre', () => {
    const v = verden();
    v.saetBygning('trampolin', 0, 12, 14, true);
    const ridder = skabt(v, 'ridder', 0, 8, 12);
    v.flyt([ridder.id], 22, 12);
    for (let i = 0; i < 300 && !(ridder.ur.hoejde > 0.5); i++) v.trin();
    expect(v.iLuften(ridder)).toBe(true);
    v.flyt([ridder.id], 8, 12);
    v.koer(4);
    expect(ridder.x).toBeGreaterThan(17);
    expect(v.kanBetraede(ridder, Math.floor(ridder.x), Math.floor(ridder.y))).toBe(true);
  });

  it('et hop fortsætter efter gem og indlæs', () => {
    const v = verden();
    v.saetBygning('trampolin', 0, 12, 14, true);
    const ridder = skabt(v, 'ridder', 0, 8, 12);
    v.flyt([ridder.id], 22, 12);
    for (let i = 0; i < 300 && !(ridder.ur.hoejde > 0); i++) v.trin();
    expect(ridder.ur.hoejde).toBeGreaterThan(0);
    const v2 = Verden.indlaes(v.gem(), katalog)!;
    const r2 = v2.figurer.find((f) => f.id === ridder.id)!;
    v2.koer(15);
    expect(ved(r2, 22, 12, 0.1)).toBe(true);
  });
});
