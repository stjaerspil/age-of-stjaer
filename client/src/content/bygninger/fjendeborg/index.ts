import type { BygningsData } from '../../../core/indhold';

/** Fjendens borg i "vælt borgen". Den laver fjender, og man vinder, når alle fjendeborge er væltet. */
const fjendeborg: BygningsData = {
  navn: 'fjendeborg',
  stoerrelse: 2,
  liv: 1200,
  pris: { trae: 0, guld: 0 },
  byggetid: 60,
  kanBygges: false,
  kunHold: 'fjende',
  evner: {
    hjerte: {},
    laver: { figurer: ['fjenderidder', 'trold'] },
    skyder: { skade: 6, raekkevidde: 5, pause: 1.2 },
  },
};
export default fjendeborg;
