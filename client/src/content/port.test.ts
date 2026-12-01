/**
 * Acceptkrav for fase 6r: port i muren og vindebro over voldgraven (version 1).
 * - Et stykke færdig mur kan laves om til en port, og tilbage igen. En voldgrav kan få en vindebro.
 * - Egne figurer går gennem porten og over broen. Fjenden kan ikke: den må vælte porten som en mur.
 * - Ingen står stille i en port eller på en bro, og lukkes porten, mens nogen går igennem, kommer de ud på et frit tern.
 * - Kun egne, færdige mure og voldgrave kan laves om, og kun dem (ikke fx et hus).
 * - Porten huskes, når spillet gemmes.
 */
import { describe, expect, it } from 'vitest';
import { testBane, t } from '../core/testhjaelp';
import { Verden, type Figur } from '../core/verden';
import { katalog } from './index';

const verden = () => new Verden(katalog, testBane(32, [], [t('borg', 0, 2, 2)], 'sandkasse', { arbejdere: 0 }));
const skabt = (v: Verden, navn: string, hold: 0 | 1 | 2, kol: number, raek: number): Figur => v.skab(navn, hold, kol, raek)!;

/** En lodret mur (eller voldgrav) i kolonne 15 over hele kortet. Giver stykket i række 12. */
const spaer = (v: Verden, navn = 'mur') => {
  let midt = 0;
  for (let r = 0; r < 32; r++) {
    const b = v.saetBygning(navn, 0, 15, r, true)!;
    if (r === 12) midt = b.id;
  }
  return midt;
};

describe('Fase 6r: port og vindebro', () => {
  it('ridderen går gennem porten, men ikke gennem muren', () => {
    const v = verden();
    const port = spaer(v);
    const ridder = skabt(v, 'ridder', 0, 12, 12);
    v.flyt([ridder.id], 18, 12);
    v.koer(4);
    expect(ridder.x).toBeLessThan(15);
    expect(v.skiftPort(port)).toBe(true);
    expect(v.erAaben(v.ting(port)!)).toBe(true);
    v.flyt([ridder.id], 18, 12);
    v.koer(4);
    expect(Math.hypot(ridder.x - 18.5, ridder.y - 12.5)).toBeLessThan(0.1);
  });

  it('broen over voldgraven virker på samme måde', () => {
    const v = verden();
    const bro = spaer(v, 'voldgrav');
    const ridder = skabt(v, 'ridder', 0, 12, 12);
    expect(v.skiftPort(bro)).toBe(true);
    v.flyt([ridder.id], 18, 12);
    v.koer(4);
    expect(Math.hypot(ridder.x - 18.5, ridder.y - 12.5)).toBeLessThan(0.1);
  });

  it('fjenden kan ikke gå gennem porten, men må vælte den', () => {
    const v = verden();
    const port = spaer(v);
    v.skiftPort(port);
    const trold = skabt(v, 'trold', 1, 18, 12);
    v.flyt([trold.id], 10, 12);
    v.koer(3);
    expect(trold.x).toBeGreaterThan(15);
    v.angrib([trold.id], port);
    v.koer(4);
    const p = v.ting(port)!;
    expect(p.liv).toBeLessThan(p.maksLiv);
  });

  it('ingen står stille i porten, og lukkes den, kommer de ud', () => {
    const v = verden();
    const port = spaer(v);
    v.skiftPort(port);
    const ridder = skabt(v, 'ridder', 0, 12, 12);
    v.flyt([ridder.id], 15, 12);
    v.koer(4);
    expect(Math.floor(ridder.x)).not.toBe(15);
    // gå igennem og luk porten midt i
    v.flyt([ridder.id], 18, 12);
    for (let i = 0; i < 40 && Math.floor(ridder.x) !== 15; i++) v.trin();
    expect(Math.floor(ridder.x)).toBe(15);
    v.skiftPort(port);
    expect(v.kanBetraede(ridder, Math.floor(ridder.x), Math.floor(ridder.y))).toBe(true);
  });

  it('ingen skyder fra porten: bueskytten går ud af den først', () => {
    const v = verden();
    const port = spaer(v);
    v.skiftPort(port);
    const skytte = skabt(v, 'bueskytte', 0, 15, 12);
    const trold = skabt(v, 'trold', 1, 18, 12);
    v.staaStille(trold, 60);
    v.tagHaendelser();
    v.angrib([skytte.id], trold.id);
    let fraPort = false;
    for (let i = 0; i < 60; i++) {
      v.trin();
      if (v.tagHaendelser().some((h) => h.t === 'slag' && h.fra === skytte.id) && Math.floor(skytte.x) === 15) fraPort = true;
    }
    expect(fraPort).toBe(false);
    expect(trold.liv).toBeLessThan(trold.maksLiv);
  });

  it('en tæt ring af mur om borgen gør den ikke urørlig: trolden vælter en mur', () => {
    const v = verden();
    for (let k = 1; k <= 4; k++) for (let r = 1; r <= 4; r++) if (k === 1 || k === 4 || r === 1 || r === 4) v.saetBygning('mur', 0, k, r, true);
    const trold = skabt(v, 'trold', 1, 10, 10);
    v.angrib([trold.id], v.bygninger.find((b) => b.navn === 'borg')!.id);
    v.koer(20);
    expect(v.bygninger.filter((b) => b.navn === 'mur' && b.liv >= b.maksLiv).length).toBeLessThan(12);
  });

  it('kun egne, færdige mure og voldgrave kan laves om', () => {
    const v = verden();
    v.giv(0, { trae: 500, guld: 500 });
    const ufaerdig = v.saetBygning('mur', 0, 10, 10, false)!;
    const fjendens = v.saetBygning('mur', 1, 12, 10, true)!;
    const hus = v.saetBygning('hus', 0, 14, 10, true)!;
    expect(v.skiftPort(ufaerdig.id)).toBe(false);
    expect(v.skiftPort(fjendens.id)).toBe(false);
    expect(v.skiftPort(hus.id)).toBe(false);
    expect(v.kanSkiftePort(hus)).toBe(false);
    expect(v.kanSkiftePort(v.saetBygning('mur', 0, 16, 10, true)!)).toBe(true);
  });

  it('porten huskes, når spillet gemmes', () => {
    const v = verden();
    const port = spaer(v);
    v.skiftPort(port);
    const v2 = Verden.indlaes(v.gem(), katalog)!;
    expect(v2.erAaben(v2.ting(port)!)).toBe(true);
  });
});
