import { describe, expect, it } from 'vitest';
import { aabnBane } from '../core/validering';
import type { Svaerhed } from '../core/indhold';
import type { Verden } from '../core/verden';
import { INDBYGGEDE_BANER } from './baner';
import { katalog } from './index';
import { Spillerbot, type BotValg } from './spillerbot';

function spil(bane: string, svaerhed: Svaerhed, botValg: BotValg | null, maksMinutter = 40): { v: Verden; minutter: number } {
  const aaben = aabnBane(INDBYGGEDE_BANER[bane], katalog, { svaerhed, froe: 3 });
  if (!aaben.verden) throw new Error(`Banen kan ikke åbnes: ${JSON.stringify(aaben.fejl)}`);
  const v = aaben.verden;
  const bot = botValg ? new Spillerbot(v, botValg) : null;
  while (v.resultat === 'igang' && v.tid < maksMinutter * 60) {
    bot?.trin(0.1);
    v.trin();
  }
  return { v, minutter: Math.round(v.tid / 6) / 10 };
}

describe('En hel bane spillet igennem uden browser', () => {
  it('vælt borgen: spilleren bygger en by og en hær og vælter fjendens borg', () => {
    const { v, minutter } = spil('skoven-1-vaelt-borgen', 'normal', {});
    console.log(`vælt borgen (normal): ${v.resultat} efter ${minutter} min`);
    expect(v.resultat).toBe('vundet');
  });

  it('hold stand: spilleren overlever alle bølger', () => {
    const { v, minutter } = spil('skoven-2-hold-stand', 'normal', {});
    console.log(`hold stand (normal): ${v.resultat} efter ${minutter} min`);
    expect(v.resultat).toBe('vundet');
  });

  it('hold stand: gør man ingenting, vælter fjenderne borgen', () => {
    const { v } = spil('skoven-2-hold-stand', 'svaer', null);
    expect(v.resultat).toBe('tabt');
  });

  // Alle de indbyggede baner med fjender (ikke sandkassen) kan vindes på normal, og man taber, hvis man intet gør.
  const medFjender = Object.keys(INDBYGGEDE_BANER).filter((navn) => !navn.includes('sandkasse'));
  it.each(medFjender)('%s kan vindes på normal', (bane) => {
    expect(spil(bane, 'normal', {}).v.resultat).toBe('vundet');
  });
  it.each(medFjender)('%s tabes, hvis man intet gør', (bane) => {
    expect(spil(bane, 'normal', null, 60).v.resultat).toBe('tabt');
  });

  // Balance (fase 8): den guidede første bane giver ro, så et barn kan nå at lære at bygge, før fjenden kommer.
  it.each(['let', 'normal', 'svaer'] as const)('første bane på %s: fjenden angriber ikke de første 6 minutter', (s) => {
    const aaben = aabnBane(INDBYGGEDE_BANER['skoven-1-vaelt-borgen'], katalog, { svaerhed: s, froe: 3 });
    const v = aaben.verden!;
    let foersteBoelge = -1;
    while (foersteBoelge < 0 && v.tid < 20 * 60) {
      v.trin();
      if (v.tagHaendelser().some((h) => h.t === 'boelge')) foersteBoelge = v.tid;
    }
    expect(foersteBoelge).toBeGreaterThanOrEqual(360);
  });

  // Balance (fase 8): svær hold stand kunne ikke vindes. Nu kan en spiller, der bygger tårne og en stor hær, vinde.
  it.each(['skoven-2-hold-stand', 'flod-hold-stand'])('%s kan vindes på svær', (bane) => {
    expect(spil(bane, 'svaer', { taarne: 6, haer: 16, arbejdere: 16 }).v.resultat).toBe('vundet');
  });

  it('vælt borgen: gør man ingenting, vælter fjenderne borgen', () => {
    const { v } = spil('skoven-1-vaelt-borgen', 'svaer', null, 60);
    expect(v.resultat).toBe('tabt');
  });
});
