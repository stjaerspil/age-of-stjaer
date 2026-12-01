import type { BygningsData } from '../../../core/indhold';

/** En port, hvor fjender kommer ud i bølger i "hold stand", med kæmpetrolden til sidst. Den kan ikke væltes (liv 0). */
const fjendeport: BygningsData = {
  navn: 'fjendeport',
  stoerrelse: 2,
  liv: 0,
  pris: { trae: 0, guld: 0 },
  byggetid: 60,
  kanBygges: false,
  kunHold: 'fjende',
  evner: { laver: { figurer: ['fjenderidder', 'trold'] }, boss: { figur: 'kaempetrold' } },
};
export default fjendeport;
