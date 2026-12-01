/**
 * Acceptkrav for fase 6t: opgradering i tre niveauer (version 1).
 * - Tårnet og muren kan opgraderes to gange (niveau 1 til 3), kanontårnet én gang. Andre bygninger kan ikke.
 * - Hvert niveau giver mere liv, og tårnet skyder længere og hårdere. Kanontårnet får kun nyt udseende (ildkugler og
 *   vandballoner), som i version 1.
 * - Prisen stiger med niveauet (kanontårnet har fast pris), og der betales. Uden råd sker der intet.
 * - Opgraderes et stykke mur, opgraderes hele det sammenhængende stykke mur på samme niveau, så langt der er råd.
 * - Kun egne, færdige bygninger kan opgraderes.
 * - Niveauet huskes, når spillet gemmes.
 */
import { describe, expect, it } from 'vitest';
import { testBane, t } from '../core/testhjaelp';
import { Verden } from '../core/verden';
import { katalog } from './index';

const verden = () => new Verden(katalog, testBane(32, [], [t('borg', 0, 2, 2)], 'sandkasse', { arbejdere: 0 }));
const skabt = (v: Verden, navn: string, hold: 0 | 1 | 2, kol: number, raek: number) => v.skab(navn, hold, kol, raek)!;

describe('Fase 6t: opgradering', () => {
  it('tårnet kan opgraderes to gange, og prisen stiger', () => {
    const v = verden();
    const taarn = v.saetBygning('taarn', 0, 10, 10, true)!;
    v.giv(0, { trae: 1000, guld: 1000 });
    expect(v.opgraderPris(taarn)).toEqual({ trae: 60, guld: 40 });
    const foer = { ...v.ressourcer(0) };
    expect(v.opgrader(taarn.id)).toBe(1);
    expect(v.niveau(taarn)).toBe(2);
    expect(v.ressourcer(0)).toMatchObject({ trae: foer.trae - 60, guld: foer.guld - 40 });
    expect(v.opgraderPris(taarn)).toEqual({ trae: 120, guld: 80 });
    expect(v.opgrader(taarn.id)).toBe(1);
    expect(v.niveau(taarn)).toBe(3);
    expect(v.kanOpgradere(taarn)).toBe(false);
    expect(v.opgrader(taarn.id)).toBe(0);
  });

  it('kanontårnet kan opgraderes én gang til fast pris, og huset slet ikke', () => {
    const v = verden();
    v.giv(0, { trae: 1000, guld: 1000 });
    const kanon = v.saetBygning('kanontaarn', 0, 10, 10, true)!;
    expect(v.opgraderPris(kanon)).toEqual({ trae: 50, guld: 80 });
    expect(v.opgrader(kanon.id)).toBe(1);
    expect(v.kanOpgradere(kanon)).toBe(false);
    expect(kanon.maksLiv).toBe(katalog.bygninger.get('kanontaarn')!.liv);
    const hus = v.saetBygning('hus', 0, 14, 10, true)!;
    expect(v.kanOpgradere(hus)).toBe(false);
    expect(v.opgrader(hus.id)).toBe(0);
  });

  it('hvert niveau giver mere liv, også til en skadet bygning', () => {
    const v = verden();
    v.giv(0, { trae: 1000, guld: 1000 });
    const taarn = v.saetBygning('taarn', 0, 10, 10, true)!;
    const foer = taarn.maksLiv;
    taarn.liv = foer - 100;
    v.opgrader(taarn.id);
    expect(taarn.maksLiv).toBe(Math.round(foer * 1.6));
    expect(taarn.liv).toBe(taarn.maksLiv - 100);
  });

  it('et opgraderet tårn skyder længere og hårdere', () => {
    // en trold lige uden for tårnets rækkevidde (5 tern) står stille
    const lav = (niveau: number) => {
      const v = verden();
      v.giv(0, { trae: 1000, guld: 1000 });
      const taarn = v.saetBygning('taarn', 0, 10, 10, true)!;
      for (let i = 1; i < niveau; i++) v.opgrader(taarn.id);
      const trold = skabt(v, 'trold', 1, 16, 10);
      v.staaStille(trold, 60);
      v.koer(3);
      return trold.maksLiv - trold.liv;
    };
    expect(lav(1)).toBe(0);
    expect(lav(3)).toBeGreaterThan(0);
    const naer = (niveau: number) => {
      const v = verden();
      v.giv(0, { trae: 1000, guld: 1000 });
      const taarn = v.saetBygning('taarn', 0, 10, 10, true)!;
      for (let i = 1; i < niveau; i++) v.opgrader(taarn.id);
      const trold = skabt(v, 'trold', 1, 13, 10);
      v.staaStille(trold, 60);
      v.tagHaendelser();
      for (let i = 0; i < 200 && !v.tagHaendelser().some((h) => h.t === 'slag'); i++) v.trin();
      return trold.maksLiv - trold.liv;
    };
    expect(naer(3)).toBeGreaterThan(naer(1));
  });

  it('muren opgraderes hele det sammenhængende stykke, så langt der er råd', () => {
    const v = verden();
    const mure = [10, 11, 12, 13, 14].map((k) => v.saetBygning('mur', 0, k, 10, true)!);
    const for_sig = v.saetBygning('mur', 0, 20, 10, true)!;
    v.giv(0, { trae: 50 - v.ressourcer(0).trae, guld: 0 });
    expect(v.opgrader(mure[2].id)).toBe(5);
    expect(mure.every((m) => v.niveau(m) === 2)).toBe(true);
    expect(v.niveau(for_sig)).toBe(1);
    expect(v.ressourcer(0).trae).toBe(0);
    // niveau 2 til 3 koster 20 træ pr. stykke: kun råd til to
    v.giv(0, { trae: 40 });
    expect(v.opgrader(mure[0].id)).toBe(2);
    expect(mure.filter((m) => v.niveau(m) === 3)).toHaveLength(2);
  });

  it('kun egne, færdige bygninger kan opgraderes', () => {
    const v = verden();
    v.giv(0, { trae: 1000, guld: 1000 });
    const ufaerdig = v.saetBygning('taarn', 0, 10, 10, false)!;
    const fjendens = v.saetBygning('taarn', 1, 12, 10, true)!;
    expect(v.opgrader(ufaerdig.id)).toBe(0);
    expect(v.opgrader(fjendens.id)).toBe(0);
    expect(v.niveau(fjendens)).toBe(1);
  });

  it('niveauet huskes, når spillet gemmes', () => {
    const v = verden();
    v.giv(0, { trae: 1000, guld: 1000 });
    const taarn = v.saetBygning('taarn', 0, 10, 10, true)!;
    v.opgrader(taarn.id);
    const v2 = Verden.indlaes(v.gem(), katalog)!;
    const t2 = v2.ting(taarn.id)!;
    expect(v2.niveau(t2)).toBe(2);
    expect(t2.maksLiv).toBe(taarn.maksLiv);
  });
});
