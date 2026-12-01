import type { FigurData } from '../../../core/indhold';

/**
 * Katapulten kører langsomt og tåler ikke meget, men kaster sten langt. Stenen er god mod bygninger
 * og rammer også fjender, der står tæt på målet (fra version 1).
 */
const katapult: FigurData = {
  navn: 'katapult',
  liv: 90,
  fart: 1.2,
  pris: { trae: 80, guld: 60 },
  traeningstid: 12,
  syn: 7,
  lyd: 'saet',
  evner: { skyder: { skade: 14, raekkevidde: 6, pause: 2.4, modBygning: 4, omraade: 1 } },
};
export default katapult;
