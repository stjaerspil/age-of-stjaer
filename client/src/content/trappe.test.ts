/**
 * Acceptkrav for trappen i byggemenuen (Martin 13/12-2026):
 * - Fra start ses kun hus, mur, kaserne og tårn, og det næste trin ses med lås sammen med nøglen (kasernen).
 * - Når kasernen står færdig, åbner trin 2 med de populære: dyrehulen og kanontårnet (og mølle og voldgrav).
 * - Møllen åbner trin 3, markedspladsen trin 4 og værkstedet trin 5. Alle 20 bygninger er med i trappen.
 * - Det åbnede bliver ved med at være åbent, når nøglebygningen væltes, og efter gem og indlæs.
 * - En bygning, man kun har brug for én af (fx dyrehulen), forsvinder fra menuen, mens man har den, og kommer igen, når den er væk.
 *   Hus, mur, voldgrav, tårne, mølle, bistade og trampolin kan bygges igen og igen.
 * - Fjenden er ikke omfattet af trappen.
 */
import { describe, expect, it } from 'vitest';
import { testBane, t } from '../core/testhjaelp';
import { byggemenu, erAabnet, maaBygge, trin } from '../core/trappe';
import { Verden } from '../core/verden';
import { katalog } from './index';

const verden = () => new Verden(katalog, testBane(40, [], [t('borg', 0, 2, 2)], 'sandkasse', { arbejdere: 2, trae: 5000, guld: 5000 }));
const aabne = (v: Verden) => byggemenu(v, 0).punkter.filter((p) => !p.laast).map((p) => p.navn);
const laaste = (v: Verden) => byggemenu(v, 0).punkter.filter((p) => p.laast).map((p) => p.navn);

/** Byg en bygning færdig med arbejderne. */
function bygFaerdig(v: Verden, navn: string, kol: number, raek: number) {
  const b = v.byg(0, navn, kol, raek);
  expect(typeof b).toBe('object');
  v.koer(120);
  const faerdig = v.bygninger.find((x) => x.navn === navn && x.hold === 0);
  expect(faerdig?.faerdig).toBe(true);
  return faerdig!;
}

describe('Trappen i byggemenuen', () => {
  it('viser fra start kun trin 1 og det næste trin med lås og kasernen som nøgle', () => {
    const v = verden();
    expect(aabne(v).sort()).toEqual(['hus', 'kaserne', 'mur', 'taarn']);
    expect(laaste(v).sort()).toEqual(['dyrehule', 'kanontaarn', 'moelle', 'voldgrav']);
    expect(byggemenu(v, 0).noegle).toBe('kaserne');
    expect(maaBygge(v, 0, 'dyrehule')).toBe(false);
    expect(maaBygge(v, 0, 'hus')).toBe(true);
  });

  it('har alle bygninger med, fordelt på fem trin med højst fire på hvert', () => {
    const kan = [...katalog.bygninger.values()].filter((d) => d.kanBygges && d.kunHold !== 'fjende');
    const prTrin = new Map<number, string[]>();
    for (const d of kan) {
      if (d.kraever) expect(kan.some((x) => x.navn === d.kraever), `${d.navn} kræver ${d.kraever}`).toBe(true);
      const n = trin(katalog, d.navn);
      prTrin.set(n, [...(prTrin.get(n) ?? []), d.navn]);
    }
    expect([...prTrin.keys()].sort()).toEqual([1, 2, 3, 4, 5]);
    for (const navne of prTrin.values()) expect(navne.length).toBeLessThanOrEqual(4);
    expect(trin(katalog, 'dyrehule')).toBe(2);
    expect(trin(katalog, 'kanontaarn')).toBe(2);
  });

  it('åbner trin for trin, når nøglebygningen står færdig, og ikke mens den kun er et fundament', () => {
    const v = verden();
    expect(typeof v.byg(0, 'kaserne', 8, 2)).toBe('object');
    expect(erAabnet(v, 0, 'dyrehule')).toBe(false);
    v.koer(120);
    expect(aabne(v)).toEqual(expect.arrayContaining(['dyrehule', 'kanontaarn', 'moelle', 'voldgrav']));
    expect(byggemenu(v, 0).noegle).toBe('moelle');
    expect(laaste(v).sort()).toEqual(['bistade', 'kattecafe', 'markedsplads', 'udkigstaarn']);
    bygFaerdig(v, 'moelle', 12, 2);
    expect(byggemenu(v, 0).noegle).toBe('markedsplads');
    bygFaerdig(v, 'markedsplads', 16, 2);
    expect(byggemenu(v, 0).noegle).toBe('vaerksted');
    expect(laaste(v).sort()).toEqual(['dinorede', 'havn']);
    bygFaerdig(v, 'vaerksted', 20, 2);
    expect(byggemenu(v, 0).noegle).toBeNull();
    expect(laaste(v)).toEqual([]);
    expect(maaBygge(v, 0, 'dinorede')).toBe(true);
  });

  it('husker det åbnede, når nøglebygningen væltes, og efter gem og indlæs', () => {
    const v = verden();
    const kaserne = bygFaerdig(v, 'kaserne', 8, 2);
    v.fjern(kaserne.id);
    expect(v.bygninger.some((b) => b.navn === 'kaserne')).toBe(false);
    expect(erAabnet(v, 0, 'dyrehule')).toBe(true);
    const igen = Verden.indlaes(v.gem(), katalog)!;
    expect(erAabnet(igen, 0, 'dyrehule')).toBe(true);
    expect(aabne(igen)).toContain('kaserne');
  });

  it('skjuler den ene dyrehule, mens man har den, og viser den igen, når den er væk', () => {
    const v = verden();
    bygFaerdig(v, 'kaserne', 8, 2);
    expect(aabne(v)).not.toContain('kaserne');
    const hule = v.byg(0, 'dyrehule', 12, 2);
    expect(typeof hule).toBe('object');
    // allerede som fundament er den væk fra menuen
    expect(aabne(v)).not.toContain('dyrehule');
    expect(maaBygge(v, 0, 'dyrehule')).toBe(false);
    v.koer(120);
    v.fjern(v.bygninger.find((b) => b.navn === 'dyrehule')!.id);
    expect(aabne(v)).toContain('dyrehule');
    expect(maaBygge(v, 0, 'dyrehule')).toBe(true);
  });

  it('lader hus, mur, voldgrav, tårne, mølle, bistade og trampolin bygges igen og igen', () => {
    for (const navn of ['hus', 'mur', 'voldgrav', 'taarn', 'kanontaarn', 'udkigstaarn', 'moelle', 'bistade', 'trampolin']) {
      expect(katalog.bygninger.get(navn)?.kunEn, navn).toBeFalsy();
    }
    // Martins liste 13/12: kun én af disse ni.
    const kunEn = [...katalog.bygninger.values()].filter((d) => d.kunEn).map((d) => d.navn).sort();
    expect(kunEn).toEqual(['dinorede', 'dyrehospital', 'dyrehule', 'havn', 'kaserne', 'kattecafe', 'markedsplads', 'troldmandstaarn', 'vaerksted']);
    const v = verden();
    bygFaerdig(v, 'hus', 8, 2);
    expect(aabne(v)).toContain('hus');
  });

  it('gælder ikke fjenden', () => {
    const v = verden();
    expect(aabne(v)).not.toContain('fjendeborg');
    // kernen spærrer ikke: trappen ligger i barnets menu og styring
    expect(v.saetBygning('dyrehule', 1, 20, 20, false)).not.toBeNull();
  });
});
