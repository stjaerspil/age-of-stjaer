/**
 * Lyd og tale (fase 8), uden browser:
 * - hver lyd i lydbanken er kort, ikke for høj og har gyldige toner,
 * - hændelserne i spillet giver de rigtige lyde, og fjendens byggeri larmer ikke,
 * - talens filer hedder noget, spillet kender (en tings navn eller et af de ekstra ord).
 */
import { describe, expect, it } from 'vitest';
import { katalog } from '../content';
import { SPILLER } from '../core/indhold';
import { t, testBane } from '../core/testhjaelp';
import { Verden } from '../core/verden';
import { LYDE, erLyd, varighed } from './lyde';
import { lydFor } from './lydvalg';
import { EKSTRA_ORD, taleNavne } from './lydspiller';

describe('Lydbanken', () => {
  it.each(Object.entries(LYDE))('%s er kort, ikke for høj og har gyldige toner', (_navn, l) => {
    expect(l.dele.length).toBeGreaterThan(0);
    expect(varighed(l)).toBeLessThanOrEqual(1.5);
    for (const d of l.dele) {
      expect(d.varighed).toBeGreaterThan(0);
      expect(d.styrke).toBeGreaterThan(0);
      expect(d.styrke).toBeLessThanOrEqual(0.3);
      if ('f' in d) {
        expect(d.f).toBeGreaterThanOrEqual(20);
        expect(d.f).toBeLessThanOrEqual(8000);
      }
    }
  });

  it('erLyd kender kun lydbankens navne', () => {
    expect(erLyd('broel')).toBe(true);
    expect(erLyd('toString')).toBe(false);
    expect(erLyd('findes-ikke')).toBe(false);
  });
});

describe('Lyden til spillets hændelser', () => {
  const v = new Verden(katalog, testBane(16, [], [t('borg', 0, 2, 2), t('borg', 1, 12, 12)], 'sandkasse', { arbejdere: 0 }));

  it('egne bygninger og figurer har deres egen lyd, ellers standardlyden', () => {
    expect(lydFor({ t: 'bygget', id: 1, navn: 'hus', hold: SPILLER }, v)).toBe('bygget');
    expect(lydFor({ t: 'bygget', id: 1, navn: 'trampolin', hold: SPILLER }, v)).toBe('boing');
    expect(lydFor({ t: 'lavet', id: 1, navn: 'trex', hold: SPILLER }, v)).toBe('broel');
    expect(lydFor({ t: 'lavet', id: 1, navn: 'ridder', hold: SPILLER }, v)).toBe('klar');
  });

  it('fjendens byggeri og figurer larmer ikke', () => {
    expect(lydFor({ t: 'bygget', id: 1, navn: 'hus', hold: 1 }, v)).toBeNull();
    expect(lydFor({ t: 'lavet', id: 1, navn: 'trold', hold: 1 }, v)).toBeNull();
    expect(lydFor({ t: 'aflever', hold: 1, ressource: 'guld', maengde: 10 }, v)).toBeNull();
    const marked = v.saetBygning('markedsplads', 1, 8, 8, true)!;
    expect(lydFor({ t: 'karavane', id: marked.id, trae: 5, guld: 5 }, v)).toBeNull();
    const egetMarked = v.saetBygning('markedsplads', SPILLER, 5, 8, true)!;
    expect(lydFor({ t: 'karavane', id: egetMarked.id, trae: 5, guld: 5 }, v)).toBe('moent');
  });

  it('træ og guld lyder forskelligt, og en bølge blæser i hornet', () => {
    expect(lydFor({ t: 'aflever', hold: SPILLER, ressource: 'trae', maengde: 10 }, v)).toBe('hug');
    expect(lydFor({ t: 'aflever', hold: SPILLER, ressource: 'guld', maengde: 10 }, v)).toBe('moent');
    expect(lydFor({ t: 'boelge', hold: 1, nr: 1 }, v)).toBe('horn');
  });

  it('en bueskytte skyder, en ridder slår, og en katapult siger bom', () => {
    const b = v.skab('bueskytte', SPILLER, 4, 4)!;
    const r = v.skab('ridder', SPILLER, 5, 4)!;
    const k = v.skab('katapult', SPILLER, 6, 4)!;
    expect(lydFor({ t: 'slag', fra: b.id, til: r.id }, v)).toBe('skud');
    expect(lydFor({ t: 'slag', fra: r.id, til: b.id }, v)).toBe('slag');
    expect(lydFor({ t: 'slag', fra: k.id, til: b.id }, v)).toBe('bom');
  });

  it('banens slutning har sin egen lyd', () => {
    expect(lydFor({ t: 'slut', resultat: 'vundet' }, v)).toBe('vundet');
    expect(lydFor({ t: 'slut', resultat: 'tabt' }, v)).toBe('tabt');
  });
});

describe('Talen', () => {
  it('hver talefil hedder det samme som en ting eller et af de ekstra ord', () => {
    const kendte = new Set<string>([...katalog.bygninger.keys(), ...katalog.figurer.keys(), ...EKSTRA_ORD]);
    for (const navn of taleNavne()) expect(kendte.has(navn), `ukendt talefil ${navn}`).toBe(true);
  });

  it('de ekstra ord har gyldige filnavne', () => {
    for (const o of EKSTRA_ORD) expect(o).toMatch(/^[a-z][a-z0-9-]+$/);
  });
});
