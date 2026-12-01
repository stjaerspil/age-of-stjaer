import type { BygningsData } from '../../../core/indhold';

/** Et tårn, der skyder på fjender, som kommer for tæt på. */
const taarn: BygningsData = {
  navn: 'taarn',
  stoerrelse: 1,
  liv: 400,
  pris: { trae: 80, guld: 40 },
  byggetid: 12,
  kanBygges: true,
  evner: { skyder: { skade: 10, raekkevidde: 5, pause: 1 }, opgraderes: { niveauer: 3, trae: 60, guld: 40 } },
};
export default taarn;
