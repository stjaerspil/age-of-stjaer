import type { FigurData } from '../../../core/indhold';

/** Arbejderen henter træ og guld og bygger. */
const arbejder: FigurData = {
  navn: 'arbejder',
  liv: 40,
  fart: 2,
  pris: { trae: 0, guld: 50 },
  traeningstid: 6,
  evner: { samler: { baerer: 10, tid: 2.4 }, bygger: { fart: 1 } },
};
export default arbejder;
