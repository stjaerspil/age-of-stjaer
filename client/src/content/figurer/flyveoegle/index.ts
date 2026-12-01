import type { FigurData } from '../../../core/indhold';

/** Flyveøglen flyver hen over skov, vand og mure og hakker fjenden. */
const flyveoegle: FigurData = {
  navn: 'flyveoegle',
  liv: 110,
  fart: 2.6,
  pris: { trae: 0, guld: 120 },
  traeningstid: 11,
  syn: 7,
  lyd: 'skrig',
  evner: { flyver: {}, slaar: { skade: 11, pause: 0.8, modBygning: 0.5 } },
};
export default flyveoegle;
