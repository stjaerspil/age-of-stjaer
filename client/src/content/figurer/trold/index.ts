import type { FigurData } from '../../../core/indhold';

/** En stor, langsom trold, der er god til at vælte mure. */
const trold: FigurData = {
  navn: 'trold',
  liv: 260,
  fart: 1.3,
  pris: { trae: 0, guld: 0 },
  traeningstid: 14,
  lyd: 'grynt',
  evner: { slaar: { skade: 18, pause: 1.2, modBygning: 2 } },
};
export default trold;
