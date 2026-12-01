import type { BygningsData } from '../../../core/indhold';

/** Kanontårnet skyder langsomt, men kuglen rammer alle fjender, der står tæt sammen (fra version 1). */
const kanontaarn: BygningsData = {
  navn: 'kanontaarn',
  stoerrelse: 1,
  liv: 400,
  pris: { trae: 100, guld: 100 },
  byggetid: 14,
  kanBygges: true,
  evner: { skyder: { skade: 24, raekkevidde: 5.5, pause: 2.6, omraade: 1.5 } },
};
export default kanontaarn;
