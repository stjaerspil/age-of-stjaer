import type { BygningsData } from '../../../core/indhold';

/** Udkigstårnet ser langt, ringer med klokken, når fjender nærmer sig, og kalder soldaterne (fra designudkastet). */
const udkigstaarn: BygningsData = {
  navn: 'udkigstaarn',
  stoerrelse: 1,
  liv: 250,
  pris: { trae: 80, guld: 20 },
  byggetid: 10,
  kanBygges: true,
  kraever: 'moelle',
  evner: { vagt: { raekkevidde: 8, kald: 6, pause: 12 } },
};
export default udkigstaarn;
