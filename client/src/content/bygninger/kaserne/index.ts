import type { BygningsData } from '../../../core/indhold';

/** Kasernen laver riddere og bueskytter. */
const kaserne: BygningsData = {
  navn: 'kaserne',
  stoerrelse: 2,
  liv: 600,
  pris: { trae: 120, guld: 0 },
  byggetid: 14,
  kanBygges: true,
  kunEn: true,
  evner: { laver: { figurer: ['ridder', 'bueskytte'] } },
};
export default kaserne;
