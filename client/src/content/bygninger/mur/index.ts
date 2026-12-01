import type { BygningsData } from '../../../core/indhold';

/** En mur spærrer vejen. Fjenden må vælte den for at komme forbi. */
const mur: BygningsData = {
  navn: 'mur',
  stoerrelse: 1,
  liv: 300,
  pris: { trae: 10, guld: 0 },
  byggetid: 2,
  kanBygges: true,
  traekkes: true,
  evner: {},
};
export default mur;
