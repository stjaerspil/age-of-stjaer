/**
 * Én fælles test over alt indhold (planens afsnit 5, modulær opbygning).
 * Ny bygning, figur, evne, landskab eller banetype? Læg mappen, og denne test tjekker den af sig selv.
 * Lyden tjekkes her: en bygning eller figur med `lyd` skal bruge en kendt lyd fra ui/lyde.ts.
 */
import { describe, expect, it } from 'vitest';
import { erBygningsData, type Pris } from '../core/indhold';
import { TERRAEN } from '../core/kort';
import { testBane, t } from '../core/testhjaelp';
import { Verden } from '../core/verden';
import { katalog, mapper, MAPPER } from './index';
import { erLyd } from '../ui/lyde';

const NAVN = /^[a-z][a-z0-9-]{1,31}$/;
const prisOk = (p: Pris) => Object.keys(p).sort().join() === 'guld,trae' && Object.values(p).every((x) => Number.isInteger(x) && x >= 0 && x <= 10000);

/** En tom sandkasse at prøve ting af i. */
// Med vand i højre side, så havnen også har en plads.
const proeveVerden = () => new Verden(katalog, testBane(16, Array.from({ length: 16 }, () => '.............~~~'), [t('borg', 0, 0, 0)], 'sandkasse', { arbejdere: 0 }));

describe('Alt indhold', () => {
  for (const [slags, moduler] of Object.entries(MAPPER)) {
    for (const { mappe, ting } of mapper(moduler as Record<string, { default: { navn: string } }>)) {
      it(`${slags}/${mappe}: mappen hedder det samme som tingen, og navnet er gyldigt`, () => {
        expect(ting.navn).toBe(mappe);
        expect(ting.navn).toMatch(NAVN);
      });
    }
  }

  it('der er indhold af hver slags', () => {
    for (const m of Object.values(MAPPER)) expect(Object.keys(m).length).toBeGreaterThan(0);
  });
});

describe.each([...katalog.bygninger.values()].map((d) => [d.navn, d] as const))('Bygningen %s', (navn, d) => {
  it('har gyldige tal og en gyldig pris', () => {
    expect([1, 2]).toContain(d.stoerrelse);
    expect(Number.isInteger(d.liv) && d.liv >= 0).toBe(true);
    expect(d.byggetid).toBeGreaterThan(0);
    expect(prisOk(d.pris)).toBe(true);
    if (d.kanBygges) expect(d.pris.trae + d.pris.guld).toBeGreaterThan(0);
    for (const terr of d.staarPaa ?? []) expect(TERRAEN).toContain(terr);
    if (d.traekkes) expect(d.stoerrelse, 'kun 1x1 kan trækkes').toBe(1);
  });

  it('har en kendt lyd (eller standardlyden)', () => {
    if (d.lyd !== undefined) expect(erLyd(d.lyd), `ukendt lyd ${d.lyd}`).toBe(true);
  });

  it('har kendte evner med gyldige tal', () => {
    for (const [evne, tal] of Object.entries(d.evner)) {
      const e = katalog.evner.get(evne);
      expect(e, `ukendt evne ${evne}`).toBeDefined();
      expect(e!.kun ?? 'bygning').toBe('bygning');
      expect(e!.tjek(tal), `${navn}: ${evne}`).toBeNull();
    }
    for (const f of katalog.egenskaber(navn).laver) expect(katalog.figurer.has(f), `laver ukendt figur ${f}`).toBe(true);
    const boss = katalog.egenskaber(navn).boss;
    if (boss) expect(katalog.figurer.has(boss), `ukendt boss ${boss}`).toBe(true);
  });

  it('kan placeres, gemmes og indlæses igen', () => {
    const v = proeveVerden();
    // Det første sted, den må stå (havnen skal ligge ved vandet).
    let [kol, raek] = [6, 6];
    for (let i = 0; i < v.kort.stoerrelse ** 2 && !v.kanPlacere(navn, kol, raek); i++) [kol, raek] = [i % v.kort.stoerrelse, Math.floor(i / v.kort.stoerrelse)];
    const b = v.saetBygning(navn, 0, kol, raek, true)!;
    expect(b).not.toBeNull();
    expect(v.bygningPaa(kol + d.stoerrelse - 1, raek + d.stoerrelse - 1)).toBe(b);
    const igen = Verden.indlaes(v.gem(), katalog)!;
    expect(igen.ting(b.id)).toMatchObject({ navn, kol, raek, liv: b.liv });
  });
});

describe.each([...katalog.figurer.values()].map((d) => [d.navn, d] as const))('Figuren %s', (navn, d) => {
  it('har gyldige tal og en gyldig pris', () => {
    expect(d.liv).toBeGreaterThan(0);
    expect(d.fart).toBeGreaterThan(0);
    expect(d.fart).toBeLessThanOrEqual(10);
    expect(d.traeningstid).toBeGreaterThan(0);
    expect(prisOk(d.pris)).toBe(true);
  });

  it('har en kendt lyd (eller standardlyden)', () => {
    if (d.lyd !== undefined) expect(erLyd(d.lyd), `ukendt lyd ${d.lyd}`).toBe(true);
  });

  it('har kendte evner med gyldige tal', () => {
    for (const [evne, tal] of Object.entries(d.evner)) {
      const e = katalog.evner.get(evne);
      expect(e, `ukendt evne ${evne}`).toBeDefined();
      expect(e!.kun ?? 'figur').toBe('figur');
      expect(e!.tjek(tal), `${navn}: ${evne}`).toBeNull();
    }
  });

  it('laves af en bygning', () => {
    const af = [...katalog.bygninger.values()].filter((b) => {
      const e = katalog.egenskaber(b.navn);
      return e.laver.includes(navn) || e.boss === navn;
    });
    expect(af.length).toBeGreaterThan(0);
  });

  it('kan sættes på kortet, gemmes og indlæses igen', () => {
    const v = proeveVerden();
    const f = v.skab(navn, 0, 8, 8)!;
    const igen = Verden.indlaes(v.gem(), katalog)!;
    expect(igen.ting(f.id)).toMatchObject({ navn, x: 8.5, y: 8.5, liv: f.liv });
  });
});

describe('Evner, landskaber og banetyper', () => {
  it('hver evne afviser forkerte tal', () => {
    for (const e of katalog.evner.values()) expect(e.tjek({ noget: 'forkert' }), e.navn).not.toBeNull();
  });

  it('hvert landskab har græs og kun kendt terræn', () => {
    for (const l of katalog.landskaber.values()) {
      expect(l.terraen).toContain('graes');
      for (const terr of l.terraen) expect(TERRAEN).toContain(terr);
    }
  });

  it('et landskabs grundlag findes og går ikke i ring', () => {
    for (const l of katalog.landskaber.values()) {
      if (!l.grundlag) continue;
      expect(katalog.landskaber.has(l.grundlag), `${l.navn} bygger på ukendt ${l.grundlag}`).toBe(true);
      const kaede = katalog.landskabKaede(l.navn);
      expect(kaede[0]).toBe(l.navn);
      expect(kaede.at(-1), `${l.navn}: grundlaget går i ring`).toSatisfy((n: string) => !katalog.landskaber.get(n)!.grundlag);
    }
  });

  it('spilleren kan komme i gang: borgen laver en arbejder, der samler og bygger', () => {
    const borge = [...katalog.bygninger.values()].filter((b) => !b.kanBygges && katalog.egenskaber(b.navn).hjerte && katalog.egenskaber(b.navn).lager);
    expect(borge.length).toBeGreaterThan(0);
    const arbejdere = borge.flatMap((b) => katalog.egenskaber(b.navn).laver).filter((f) => katalog.egenskaber(f).samler && katalog.egenskaber(f).bygger);
    expect(arbejdere.length).toBeGreaterThan(0);
  });

  it('bygninger og figurer har ikke samme navn', () => {
    for (const navn of katalog.bygninger.keys()) expect(katalog.figurer.has(navn)).toBe(false);
    expect(erBygningsData(katalog.bygninger.get('borg')!)).toBe(true);
  });
});
