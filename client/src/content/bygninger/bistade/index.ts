import type { BygningsData } from '../../../core/indhold';

/** Bistadet: en sværm bier jager fjender væk fra et område omkring stadet (fra designudkastet). */
const bistade: BygningsData = {
  navn: 'bistade',
  stoerrelse: 1,
  liv: 200,
  pris: { trae: 60, guld: 40 },
  byggetid: 8,
  kanBygges: true,
  kraever: 'moelle',
  evner: { svaerm: { skade: 5, raekkevidde: 3, pause: 20, afstand: 3 } },
};
export default bistade;
