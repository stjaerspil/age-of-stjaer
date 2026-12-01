import type { FigurData } from '../../../core/indhold';

/** Troldmanden skyder lyn med sin stav. Han tåler ikke meget. */
const troldmand: FigurData = {
  navn: 'troldmand',
  liv: 70,
  fart: 1.7,
  pris: { trae: 0, guld: 90 },
  traeningstid: 10,
  syn: 7,
  lyd: 'magi',
  evner: { skyder: { skade: 16, raekkevidde: 4.5, pause: 1.6 } },
};
export default troldmand;
