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

  it('vælt borgen: gør man ingenting, vælter fjenderne borgen', () => {
    const { v } = spil('skoven-1-vaelt-borgen', 'svaer', null, 60);
    expect(v.resultat).toBe('tabt');
  });
});
