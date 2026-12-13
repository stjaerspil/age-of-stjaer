import type { BygningsData } from '../../../core/indhold';

/** Dyrehospitalet heler dyr og soldater i nærheden og laver enhjørninger. */
const dyrehospital: BygningsData = {
  navn: 'dyrehospital',
  stoerrelse: 2,
  liv: 400,
  pris: { trae: 100, guld: 60 },
  byggetid: 14,
  kanBygges: true,
  kraever: 'markedsplads',
  kunEn: true,
  evner: { heler: { styrke: 5, raekkevidde: 4, pause: 1.5 }, laver: { figurer: ['enhjoerning'] } },
};
export default dyrehospital;
