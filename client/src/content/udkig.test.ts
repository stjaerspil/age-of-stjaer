/**
 * Acceptkrav for fase 6l: udkigstårnet fra designudkastet.
 * - Udkigstårnet kan bygges.
 * - Kommer en fjende inden for udkigstårnets syn, ringer klokken (en hændelse, som spillet viser),
 *   og egne soldater, der hviler tæt på tårnet, går til angreb på fjenden, også selvom de ikke selv kan se den.
 * - Klokken ringer ikke hvert øjeblik, kun med en pause imellem, og for den samme fjende kun én gang i minuttet
 *   (en fjende på en ø, som ingen kan nå, får ikke klokken til at ringe hele tiden).
 * - Fjender, der bare står vagt, får ikke klokken til at ringe, kun fjender på vej et sted hen.
 * - Løber fjenden langt væk, går de kaldte soldater tilbage til deres plads, så tårnet ikke tømmes for vagter.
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
/** En fjende på vej mod (kol, raek), men holdt stille i `tid` sekunder, så testen ved, hvor den er. */
const paaVej = (v: Verden, f: Figur, kol: number, raek: number, tid: number) => {
  v.flyt([f.id], kol, raek);
  v.staaStille(f, tid);
};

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
    paaVej(v, trold, 14, 12, 30);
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
    paaVej(v, trold, 14, 12, 30);
    v.koer(2);
    expect(ridder.ordre.t).toBe('hvil');
  });

  it('klokken ringer ikke hvert øjeblik', () => {
    const v = verden();
    v.saetBygning('udkigstaarn', 0, 14, 12, true);
    const trold = skabt(v, 'trold', 1, 21, 12);
    paaVej(v, trold, 14, 12, 60);
    v.tagHaendelser();
    v.koer(5);
    expect(klokker(v.tagHaendelser())).toHaveLength(1);
    // en ny fjende efter pausen får klokken til at ringe igen, den samme gør ikke
    const trold2 = skabt(v, 'trold', 1, 21, 14);
    paaVej(v, trold2, 14, 14, 60);
    v.koer(4);
    expect(klokker(v.tagHaendelser())).toHaveLength(0);
    v.koer(10);
    expect(klokker(v.tagHaendelser())).toEqual([expect.objectContaining({ maal: trold2.id })]);
    v.koer(30);
    expect(klokker(v.tagHaendelser())).toHaveLength(0);
  });

  it('en fjende, ingen kan nå, får ikke klokken til at ringe hele tiden', () => {
    // trolden står på en ø af vand omkring den
    const rows: string[] = [];
    for (let r = 0; r <= 15; r++) {
      let row = '';
      for (let k = 0; k <= 24; k++) row += k >= 18 && (r >= 9 && r <= 15) && (k === 18 || k === 24 || r === 9 || r === 15) ? '~' : '.';
      rows.push(row);
    }
    const v = new Verden(katalog, testBane(32, rows, [t('borg', 0, 2, 2)], 'sandkasse', { arbejdere: 0 }));
    v.saetBygning('udkigstaarn', 0, 14, 12, true);
    const ridder = skabt(v, 'ridder', 0, 12, 12);
    const trold = skabt(v, 'trold', 1, 21, 12);
    v.flyt([trold.id], 22, 12);
    v.tagHaendelser();
    v.koer(55);
    expect(klokker(v.tagHaendelser())).toHaveLength(1);
    expect(ridder.ordre.t).not.toBe('angrib');
  });

  it('fjender, der bare står vagt, får ikke klokken til at ringe', () => {
    const v = verden();
    v.saetBygning('udkigstaarn', 0, 14, 12, true);
    const ridder = skabt(v, 'ridder', 0, 12, 12);
    skabt(v, 'trold', 1, 21, 12);
    v.tagHaendelser();
    v.koer(5);
    expect(klokker(v.tagHaendelser())).toHaveLength(0);
    expect(ridder.ordre.t).toBe('hvil');
  });

  it('løber fjenden langt væk, går ridderen tilbage til sin plads', () => {
    const v = verden();
    v.saetBygning('udkigstaarn', 0, 14, 12, true);
    const ridder = skabt(v, 'ridder', 0, 12, 12);
    const trold = skabt(v, 'trold', 1, 21, 12);
    v.flyt([trold.id], 30, 30);
    v.trin();
    expect(ridder.ordre).toMatchObject({ t: 'angrib', maal: trold.id });
    v.koer(40);
    expect(Math.hypot(ridder.x - 12.5, ridder.y - 12.5)).toBeLessThan(1);
    expect(ridder.ordre.t).toBe('hvil');
  });

  it('arbejdere og travle soldater forstyrres ikke', () => {
    const v = verden();
    v.saetBygning('udkigstaarn', 0, 14, 12, true);
    const arbejder = skabt(v, 'arbejder', 0, 13, 13);
    const ridder = skabt(v, 'ridder', 0, 12, 12);
    v.flyt([ridder.id], 6, 12);
    const trold = skabt(v, 'trold', 1, 21, 12);
    paaVej(v, trold, 14, 12, 30);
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
    paaVej(v, trold, 14, 12, 30);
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
    paaVej(v, ridder, 20, 20, 30);
    v.trin();
    expect(trold.ordre).toMatchObject({ t: 'angrib', maal: ridder.id });
  });
});
