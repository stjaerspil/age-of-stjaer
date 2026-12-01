import type { FigurData } from '../../../core/indhold';

/** Lavabamsen fra version 1: dens slag brænder alle fjender tæt på målet. */
const lavabamse: FigurData = {
  navn: 'lavabamse',
  liv: 320,
  fart: 1.8,
  pris: { trae: 0, guld: 180 },
  traeningstid: 13,
  syn: 6,
  lyd: 'broel',
  evner: { slaar: { skade: 16, pause: 1, modBygning: 1.5, omraade: 1.7 } },
};
export default lavabamse;
