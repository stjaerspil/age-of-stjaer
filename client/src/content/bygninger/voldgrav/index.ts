import type { BygningsData } from '../../../core/indhold';

/** En voldgrav med vand spærrer vejen. Fjenden må fylde den op (vælte den) for at komme over. Trækkes med fingeren. */
const voldgrav: BygningsData = {
  navn: 'voldgrav',
  stoerrelse: 1,
  liv: 200,
  pris: { trae: 0, guld: 5 },
  byggetid: 2,
  kanBygges: true,
  traekkes: true,
  evner: {},
};
export default voldgrav;
