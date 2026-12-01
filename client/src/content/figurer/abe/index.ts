import type { FigurData } from '../../../core/indhold';

/** Aben klatrer over mure og kaster bananer langt, men tåler ikke meget. */
const abe: FigurData = {
  navn: 'abe',
  liv: 45,
  fart: 2.3,
  pris: { trae: 30, guld: 70 },
  traeningstid: 9,
  syn: 7,
  lyd: 'pip',
  evner: { klatrer: {}, skyder: { skade: 10, raekkevidde: 4.5, pause: 1.2, modBygning: 0.5 } },
};
export default abe;
