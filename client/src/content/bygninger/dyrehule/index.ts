import type { BygningsData } from '../../../core/indhold';

/** Dyrehulen fra version 1: elefanter, drager, aber og ørne. */
const dyrehule: BygningsData = {
  navn: 'dyrehule',
  stoerrelse: 2,
  liv: 450,
  pris: { trae: 120, guld: 120 },
  byggetid: 16,
  kanBygges: true,
  evner: { laver: { figurer: ['elefant', 'drage', 'abe', 'oern'] } },
};
export default dyrehule;
