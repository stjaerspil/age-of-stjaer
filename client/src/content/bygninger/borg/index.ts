import type { BygningsData } from '../../../core/indhold';

/** Spillerens borg. Holdets hjerte: vælter den, er spillet tabt. Laver arbejdere og skyder lidt selv. */
const borg: BygningsData = {
  navn: 'borg',
  stoerrelse: 2,
  liv: 1500,
  pris: { trae: 0, guld: 0 },
  byggetid: 60,
  kanBygges: false,
  kunHold: 'spiller',
  evner: {
    hjerte: {},
    lager: {},
    husly: { pladser: 6 },
    laver: { figurer: ['arbejder'] },
    skyder: { skade: 6, raekkevidde: 5, pause: 1.2 },
  },
};
export default borg;
