import type { BygningsData } from '../../../core/indhold';

/** Møllen giver langsomt træ og guld helt af sig selv. */
const moelle: BygningsData = {
  navn: 'moelle',
  stoerrelse: 2,
  liv: 350,
  pris: { trae: 120, guld: 60 },
  byggetid: 12,
  kanBygges: true,
  kraever: 'kaserne',
  evner: { 'laver-ressourcer': { trae: 3, guld: 3, hver: 4 } },
};
export default moelle;
