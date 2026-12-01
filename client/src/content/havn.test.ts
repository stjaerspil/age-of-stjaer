/**
 * Acceptkrav for fase 6s: havnen med hangarskibet (version 1).
 * - Havnen kan kun bygges lige ved vandet. En bane med en havn langt fra vandet er ødelagt.
 * - Havnen laver hangarskibe, og de kommer ud på vandet ved havnen.
 * - Skibet sejler på floden (også over vadesteder), men aldrig op på land.
 * - Skibet sender fly langt ind over land: det rammer en fjende, der står et godt stykke fra bredden.
 * - Sendes skibe og riddere samme sted hen, kommer skibene på vandet og ridderne på land. Trykkes der langt inde
 *   i landet, sejler skibet så tæt på som muligt.
 * - Ligger havnen ved en lille sø, kommer skibet ud i søen, ikke i en flod længere væk.
 * - Ørnen kan ikke løfte skibet, og skibet hopper ikke på trampoliner.
 * - Et skib midt på floden huskes, når spillet gemmes.
 */
import { describe, expect, it } from 'vitest';
import { testBane, t } from '../core/testhjaelp';
import { validerBane } from '../core/validering';
import { Verden, type Figur } from '../core/verden';
import { katalog } from './index';

/** En flod (lodret) fra kolonne 14 til 17 over hele kortet, med et vadested i række 20. */
const flod = (): string[] => Array.from({ length: 32 }, (_, r) => (r === 20 ? '..............====' : '..............~~~~'));
const bane = (ting = [t('borg', 0, 2, 2)]) => testBane(32, flod(), ting, 'sandkasse', { arbejdere: 0 });
const verden = () => new Verden(katalog, bane());
const skabt = (v: Verden, navn: string, hold: 0 | 1 | 2, kol: number, raek: number): Figur => v.skab(navn, hold, kol, raek)!;
const paaVand = (v: Verden, f: Figur) => ['vand', 'vadested'].includes(v.kort.hent(Math.floor(f.x), Math.floor(f.y)));

describe('Fase 6s: havn og hangarskib', () => {
  it('havnen kan kun bygges lige ved vandet', () => {
    const v = verden();
    expect(v.kanPlacere('havn', 12, 10)).toBe(true);
    expect(v.kanPlacere('havn', 6, 10)).toBe(false);
    expect(v.kanPlacere('havn', 11, 10)).toBe(false);
    v.giv(0, { trae: 1000, guld: 1000 });
    expect(v.byg(0, 'havn', 6, 10)).toBe('ikke-plads');
  });

  it('en bane med en havn langt fra vandet er ødelagt', () => {
    expect(validerBane(bane([t('borg', 0, 2, 2), t('havn', 0, 12, 10)]), katalog)).not.toContainEqual(expect.objectContaining({ ting: 'havn' }));
    expect(validerBane(bane([t('borg', 0, 2, 2), t('havn', 0, 6, 10)]), katalog)).toContainEqual(expect.objectContaining({ kode: 'ulovligt-tern', ting: 'havn' }));
  });

  it('havnen laver hangarskibe, og de kommer ud på vandet', () => {
    const v = verden();
    const havn = v.saetBygning('havn', 0, 12, 10, true)!;
    v.giv(0, { trae: 1000, guld: 1000 });
    expect(v.traen(havn.id, 'hangarskib')).toBe('ok');
    v.koer(20);
    const skib = v.figurer.find((f) => f.navn === 'hangarskib');
    expect(skib).toBeDefined();
    expect(paaVand(v, skib!)).toBe(true);
  });

  it('skibet sejler på floden og over vadestedet, men aldrig op på land', () => {
    const v = verden();
    const skib = skabt(v, 'hangarskib', 0, 15, 4);
    v.flyt([skib.id], 16, 28);
    v.koer(25);
    expect(Math.hypot(skib.x - 16.5, skib.y - 28.5)).toBeLessThan(0.2);
    v.flyt([skib.id], 6, 28);
    for (let i = 0; i < 100; i++) {
      v.trin();
      expect(paaVand(v, skib)).toBe(true);
    }
    expect(skib.x).toBeGreaterThanOrEqual(14);
  });

  it('skibet sender fly langt ind over land', () => {
    const v = verden();
    const skib = skabt(v, 'hangarskib', 0, 14, 12);
    const trold = skabt(v, 'trold', 1, 6, 12);
    v.staaStille(trold, 60);
    v.angrib([skib.id], trold.id);
    v.koer(10);
    expect(trold.liv).toBeLessThan(trold.maksLiv);
    expect(paaVand(v, skib)).toBe(true);
  });

  it('skibe og riddere sendt samme sted hen: skibet på vandet, ridderen på land', () => {
    const v = verden();
    const skib = skabt(v, 'hangarskib', 0, 15, 4);
    const ridder = skabt(v, 'ridder', 0, 12, 4);
    v.flyt([skib.id, ridder.id], 13, 10);
    v.koer(15);
    expect(paaVand(v, skib)).toBe(true);
    expect(paaVand(v, ridder)).toBe(false);
    expect(Math.hypot(skib.x - 14.5, skib.y - 10.5)).toBeLessThan(1.5);
    expect(Math.hypot(ridder.x - 13.5, ridder.y - 10.5)).toBeLessThan(1.5);
  });

  it('trykkes der langt inde i landet, sejler skibet så tæt på som muligt', () => {
    const v = verden();
    const skib = skabt(v, 'hangarskib', 0, 15, 4);
    v.flyt([skib.id], 2, 24);
    v.koer(20);
    expect(Math.hypot(skib.x - 14.5, skib.y - 24.5)).toBeLessThan(0.2);
  });

  it('ved en lille sø kommer skibet ud i søen', () => {
    const rows = flod().map((row, r) => (r === 10 || r === 11 ? '..........~~' + row.slice(12) : row));
    const v = new Verden(katalog, testBane(32, rows, [t('borg', 0, 2, 2)], 'sandkasse', { arbejdere: 0 }));
    const havn = v.saetBygning('havn', 0, 8, 10, true)!;
    expect(havn).not.toBeNull();
    const skib = v.skabVed('hangarskib', 0, havn)!;
    expect(skib.x).toBeGreaterThan(10);
    expect(skib.x).toBeLessThan(12);
  });

  it('ørnen kan ikke løfte skibet, og skibet hopper ikke på trampolinen', () => {
    const v = verden();
    const skib = skabt(v, 'hangarskib', 0, 14, 12);
    const oern = skabt(v, 'oern', 1, 12, 12);
    v.angrib([oern.id], skib.id);
    v.koer(5);
    expect(v.holdtAf(skib)).toBe(false);
    expect(paaVand(v, skib)).toBe(true);
    v.saetBygning('trampolin', 0, 13, 14, true);
    v.flyt([skib.id], 6, 14);
    v.koer(10);
    expect(paaVand(v, skib)).toBe(true);
    expect(skib.ur.hoejde ?? 0).toBe(0);
  });

  it('et skib midt på floden huskes, når spillet gemmes', () => {
    const v = verden();
    const skib = skabt(v, 'hangarskib', 0, 15, 4);
    v.flyt([skib.id], 15, 28);
    v.koer(5);
    const v2 = Verden.indlaes(v.gem(), katalog)!;
    const s2 = v2.figurer.find((f) => f.id === skib.id)!;
    v2.koer(25);
    expect(Math.hypot(s2.x - 15.5, s2.y - 28.5)).toBeLessThan(0.2);
  });
});
