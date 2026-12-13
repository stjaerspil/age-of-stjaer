import type { BygningsData } from '../../../core/indhold';

/** Trampolinen skyder egne figurer hen over mure og vand (fra designudkastet). */
const trampolin: BygningsData = {
  navn: 'trampolin',
  stoerrelse: 1,
  liv: 150,
  pris: { trae: 60, guld: 10 },
  byggetid: 8,
  kanBygges: true,
  kraever: 'markedsplads',
  lyd: 'boing',
  evner: { trampolin: { raekkevidde: 8 } },
};
export default trampolin;
