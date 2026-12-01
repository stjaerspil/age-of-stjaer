import type { BygningsData } from '../../../core/indhold';

/** Et lille hus: plads til fem figurer mere. */
const hus: BygningsData = {
  navn: 'hus',
  stoerrelse: 1,
  liv: 250,
  pris: { trae: 50, guld: 0 },
  byggetid: 8,
  kanBygges: true,
  evner: { husly: { pladser: 5 } },
};
export default hus;
