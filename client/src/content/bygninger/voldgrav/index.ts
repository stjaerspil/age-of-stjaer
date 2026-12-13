import type { BygningsData } from '../../../core/indhold';

/** En voldgrav med vand spærrer vejen. Fjenden må fylde den op (vælte den) for at komme over. Trækkes med fingeren. Kan få en vindebro, som kun egne figurer kan gå over. */
const voldgrav: BygningsData = {
  navn: 'voldgrav',
  stoerrelse: 1,
  liv: 200,
  pris: { trae: 0, guld: 5 },
  byggetid: 2,
  kanBygges: true,
  kraever: 'kaserne',
  traekkes: true,
  lyd: 'plask',
  evner: { port: {} },
};
export default voldgrav;
