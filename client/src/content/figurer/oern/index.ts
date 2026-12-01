import type { FigurData } from '../../../core/indhold';

/**
 * Ørnen flyver hurtigt, griber en fjende på jorden, flyver den langt væk fra borgen og smider den (version 1).
 * Flyvere slår den bare. Den gør næsten intet ved bygninger og går ikke selv efter dem.
 */
const oern: FigurData = {
  navn: 'oern',
  liv: 110,
  fart: 3.6,
  pris: { trae: 0, guld: 160 },
  traeningstid: 12,
  syn: 8,
  lyd: 'skrig',
  evner: { flyver: {}, loefter: { afstand: 9 }, slaar: { skade: 30, pause: 4, modBygning: 0.2 } },
};
export default oern;
