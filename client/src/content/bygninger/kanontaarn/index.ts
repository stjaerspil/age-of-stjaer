import type { BygningsData } from '../../../core/indhold';

/**
 * Kanontårnet skyder langsomt, men kuglen rammer alle fjender, der står tæt sammen (fra version 1).
 * Det skyder længere end en katapult, så det kan forsvare borgen mod dem.
 */
const kanontaarn: BygningsData = {
  navn: 'kanontaarn',
  stoerrelse: 1,
  liv: 400,
  pris: { trae: 100, guld: 100 },
  byggetid: 14,
  kanBygges: true,
  kraever: 'kaserne',
  evner: { skyder: { skade: 24, raekkevidde: 6.5, pause: 2.6, omraade: 1.5 }, opgraderes: { niveauer: 2, trae: 50, guld: 80, fast: 1, kunUdseende: 1 } },
};
export default kanontaarn;
