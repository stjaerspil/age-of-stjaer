import type { FigurData } from '../../../core/indhold';

/** Dragen flyver over alt og spyr ild. */
const drage: FigurData = {
  navn: 'drage',
  liv: 180,
  fart: 2.4,
  pris: { trae: 0, guld: 200 },
  traeningstid: 16,
  lyd: 'broel',
  evner: { flyver: {}, skyder: { skade: 16, raekkevidde: 3, pause: 1, modBygning: 1.5 } },
};
export default drage;
