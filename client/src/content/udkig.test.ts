/**
 * Acceptkrav for fase 6l: udkigstårnet fra designudkastet.
 * - Udkigstårnet kan bygges.
 * - Kommer en fjende inden for udkigstårnets syn, ringer klokken (en hændelse, som spillet viser),
 *   og egne soldater, der hviler tæt på tårnet, går til angreb på fjenden, også selvom de ikke selv kan se den.
 * - Klokken ringer ikke hvert øjeblik, kun med en pause imellem.
 * - Arbejdere og soldater, der er i gang med noget andet, forstyrres ikke.
 * - Et tårn, der ikke er bygget færdigt, gør intet, og egne figurer får ikke klokken til at ringe.
 * - Fjendens udkigstårn kalder fjendens soldater på samme måde.
 */
import { describe, expect, it } from 'vitest';
import { testBane, t } from '../core/testhjaelp';
import { Verden, type Figur, type Haendelse } from '../core/verden';
import { katalog } from './index';

const verden = () => new Verden(katalog, testBane(32, [], [t('borg', 0, 2, 2)], 'sandkasse', { arbejdere: 0 }));
const skabt = (v: Verden, navn: string, hold: 0 | 1 | 2, kol: number, raek: number): Figur => v.skab(navn, hold, kol, raek)!;
const klokker = (h: Haendelse[]) => h.filter((x) => x.t === 'klokke');

describe('Fase 6l: udkigstårnet', () => {
  it('udkigstårnet kan bygges', () => {
    const d = katalog.bygninger.get('udkigstaarn')!;
    expect(d.kanBygges).toBe(true);
    const v = verden();
    v.giv(0, { trae: 500, guld: 500 });
    expect(v.saetBygning('udkigstaarn', 0, 12, 12, false)).not.toBeNull();
  });

  it('klokken ringer, og hvilende soldater går til angreb på en fjende, de ikke selv kan se', () => {
    const v = verden();
    const taarn = v.saetBygning('udkigstaarn', 0, 14, 12, true)!;
    const ridder = skabt(v, 'ridder', 0, 12, 12);
    const trold = skabt(v, 'trold', 1, 21, 12);
    v.staaStille(trold, 30);
    v.tagHaendelser();
    v.trin();
    const h = klokker(v.tagHaendelser());
    expect(h).toEqual([{ t: 'klokke', id: taarn.id, maal: trold.id }]);
    expect(ridder.ordre).toMatchObject({ t: 'angrib', maal: trold.id });
    v.koer(8);
    expect(trold.liv).toBeLessThan(trold.maksLiv);
  });

  it('uden tårnet bliver soldaten stående', () => {
    const v = verden();
    const ridder = skabt(v, 'ridder', 0, 12, 12);
    const trold = skabt(v, 'trold', 1, 21, 12);
    v.staaStille(trold, 30);
    v.koer(2);
    expect(ridder.ordre.t).toBe('hvil');
  });

  it('klokken ringer ikke hvert øjeblik', () => {
    const v = verden();
    v.saetBygning('udkigstaarn', 0, 14, 12, true);
    const trold = skabt(v, 'trold', 1, 21, 12);
    v.staaStille(trold, 60);
    v.tagHaendelser();
    v.koer(5);
    expect(klokker(v.tagHaendelser())).toHaveLength(1);
    v.koer(10);
    expect(klokker(v.tagHaendelser())).toHaveLength(1);
  });

  it('arbejdere og travle soldater forstyrres ikke', () => {
    const v = verden();
    v.saetBygning('udkigstaarn', 0, 14, 12, true);
    const arbejder = skabt(v, 'arbejder', 0, 13, 13);
    const ridder = skabt(v, 'ridder', 0, 12, 12);
    v.flyt([ridder.id], 6, 12);
    const trold = skabt(v, 'trold', 1, 21, 12);
    v.staaStille(trold, 30);
    v.trin();
    expect(arbejder.ordre.t).toBe('hvil');
    expect(ridder.ordre.t).toBe('gaa');
  });

  it('et tårn, der ikke er færdigt, gør intet, og egne figurer får ikke klokken til at ringe', () => {
    const v = verden();
    v.giv(0, { trae: 500, guld: 500 });
    v.saetBygning('udkigstaarn', 0, 14, 12, false);
    const ridder = skabt(v, 'ridder', 0, 12, 12);
    const trold = skabt(v, 'trold', 1, 21, 12);
    v.staaStille(trold, 30);
    v.tagHaendelser();
    v.koer(2);
    expect(klokker(v.tagHaendelser())).toHaveLength(0);
    expect(ridder.ordre.t).toBe('hvil');

    const v2 = verden();
    v2.saetBygning('udkigstaarn', 0, 14, 12, true);
    skabt(v2, 'ridder', 0, 18, 12);
    v2.tagHaendelser();
    v2.koer(2);
    expect(klokker(v2.tagHaendelser())).toHaveLength(0);
  });

  it('fjendens udkigstårn kalder fjendens soldater', () => {
    const v = verden();
    v.saetBygning('udkigstaarn', 1, 20, 20, true);
    const trold = skabt(v, 'trold', 1, 22, 20);
    const ridder = skabt(v, 'ridder', 0, 12, 20);
    v.staaStille(ridder, 30);
    v.trin();
    expect(trold.ordre).toMatchObject({ t: 'angrib', maal: ridder.id });
  });
});
