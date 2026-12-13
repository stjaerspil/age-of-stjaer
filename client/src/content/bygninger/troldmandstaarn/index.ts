import type { BygningsData } from '../../../core/indhold';

/** Troldmandstårnet skyder lyn efter fjender og laver troldmænd. */
const troldmandstaarn: BygningsData = {
  navn: 'troldmandstaarn',
  stoerrelse: 1,
  liv: 320,
  pris: { trae: 80, guld: 100 },
  byggetid: 14,
  kanBygges: true,
  kraever: 'markedsplads',
  kunEn: true,
  lyd: 'magi',
  evner: { skyder: { skade: 14, raekkevidde: 5, pause: 1.6 }, laver: { figurer: ['troldmand'] } },
};
export default troldmandstaarn;
