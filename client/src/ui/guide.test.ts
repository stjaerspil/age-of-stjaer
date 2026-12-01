/** Den guidede første bane: hånden finder altid vej, også når barnet trykker på noget andet undervejs. */
import { describe, expect, it } from 'vitest';
import { aabnBane } from '../core/validering';
import { SPILLER } from '../core/indhold';
import type { Tern } from '../core/sti';
import { INDBYGGEDE_BANER } from '../content/baner';
import { katalog } from '../content';
import { guideSkridt, type GuideSpil } from './guide';

function opstil() {
  const v = aabnBane(INDBYGGEDE_BANER['skoven-1-vaelt-borgen'], katalog).verden!;
  const tilstand = { figurer: [] as number[], bygning: null as number | null, aaben: false, valgt: null as string | null, skygge: null as Tern | null };
  const g: GuideSpil = {
    v,
    valgt: () => ({ figurer: tilstand.figurer, bygning: tilstand.bygning }),
    menu: () => ({ aaben: tilstand.aaben, valgt: tilstand.valgt, skygge: tilstand.skygge }),
    tilSide: (x, y) => ({ x, y }),
    kanBygge: (navn, k, r) => v.kanPlacere(navn, k, r) && v.kanBetale(SPILLER, katalog.bygninger.get(navn)!.pris),
    vis: () => {},
  };
  const skridt = guideSkridt();
  const find = (navn: string) => skridt.find((s) => s.navn === navn)!;
  return { v, g, tilstand, find };
}

describe('Guiden', () => {
  it('peger først på en arbejder, så på skoven', () => {
    const { v, g, tilstand, find } = opstil();
    const trae = find('trae');
    expect(trae.maal(g)).toHaveProperty('verden');
    const arbejder = v.figurer.find((f) => f.hold === SPILLER)!;
    tilstand.figurer = [arbejder.id];
    const m = trae.maal(g) as { verden: { x: number; y: number } };
    expect(m.verden).toBeDefined();
    // er en bygning valgt (barnet trykkede på borgen), peger hånden på tilbage først
    tilstand.bygning = v.hjerter(SPILLER)[0].id;
    expect(trae.maal(g)).toEqual({ knap: 'tilbage' });
  });

  it('huset: byg, huset, jorden og hammeren, og tilbage igen, hvis barnet lukker menuen', () => {
    const { g, tilstand, find } = opstil();
    const hus = find('hus');
    expect(hus.maal(g)).toEqual({ knap: 'byg' });
    tilstand.aaben = true;
    expect(hus.maal(g)).toEqual({ knap: 'byg-hus' });
    tilstand.valgt = 'hus';
    const jord = hus.maal(g) as { verden: { x: number; y: number } };
    expect(jord.verden).toBeDefined();
    // skyggen ligger på et lovligt sted: hammeren
    const borg = g.v.hjerter(SPILLER)[0];
    let sted: Tern | null = null;
    for (let d = 3; d < 12 && !sted; d++) if (g.v.kanPlacere('hus', borg.kol + d, borg.raek + 1)) sted = [borg.kol + d, borg.raek + 1];
    tilstand.skygge = sted;
    expect(hus.maal(g)).toEqual({ knap: 'hammer' });
    // barnet fortryder og lukker menuen: hånden peger på byg igen
    tilstand.aaben = false;
    tilstand.valgt = null;
    tilstand.skygge = null;
    expect(hus.maal(g)).toEqual({ knap: 'byg' });
  });

  it('peger ingen steder, når der ikke er råd, og er gjort, når huset står der', () => {
    const { v, g, find } = opstil();
    const hus = find('hus');
    v.t.ressourcer[SPILLER] = { trae: 0, guld: 0 };
    expect(hus.maal(g)).toBeNull();
    const borg = v.hjerter(SPILLER)[0];
    for (let d = 3; d < 12; d++) if (v.saetBygning('hus', SPILLER, borg.kol + d, borg.raek + 1, true)) break;
    expect(hus.gjort(g)).toBe(true);
  });

  it('ridderen: er kasernen revet ned, bygges en ny; ALLE og så fjendens borg', () => {
    const { v, g, tilstand, find } = opstil();
    const ridder = find('ridder');
    expect(ridder.maal(g)).toEqual({ knap: 'byg' });
    const borg = v.hjerter(SPILLER)[0];
    let kaserne = null;
    for (let d = 3; d < 12 && !kaserne; d++) kaserne = v.saetBygning('kaserne', SPILLER, borg.kol + d, borg.raek + 2, true) ?? null;
    expect(kaserne).toBeTruthy();
    expect(ridder.maal(g)).toHaveProperty('verden');
    tilstand.bygning = kaserne!.id;
    expect(ridder.maal(g)).toEqual({ knap: 'laver-ridder' });
    tilstand.aaben = true;
    expect(ridder.maal(g)).toEqual({ knap: 'byg-tilbage' });

    const angrib = find('angrib');
    tilstand.aaben = false;
    expect(angrib.maal(g)).toBeNull(); // ingen ridder endnu
    const r = v.skab('ridder', SPILLER, borg.kol + 3, borg.raek + 5)!;
    expect(ridder.gjort(g)).toBe(true);
    expect(angrib.maal(g)).toEqual({ knap: 'tilbage' });
    tilstand.bygning = null;
    expect(angrib.maal(g)).toEqual({ knap: 'alle' });
    tilstand.figurer = [r.id];
    expect(angrib.maal(g)).toMatchObject({ vis: true });
    // en ridder, der selv har fået øje på en fjende, tæller ikke
    r.ordre = { t: 'angrib', maal: 1, selv: true };
    expect(angrib.gjort(g)).toBe(false);
    r.ordre = { t: 'angrib', maal: 1 };
    expect(angrib.gjort(g)).toBe(true);
  });
});
