import type { FigurData } from '../../../core/indhold';

/**
 * Hangarskibet sejler på floden og sender små fly langt ind over land (fra version 1).
 * Det kan ikke gå i land, så fjender med sværd kan kun ramme det fra bredden.
 */
const hangarskib: FigurData = {
  navn: 'hangarskib',
  liv: 500,
  fart: 1.6,
  pris: { trae: 200, guld: 200 },
  traeningstid: 18,
  syn: 10,
  stoerrelse: 1.6,
  lyd: 'motor',
  evner: { sejler: {}, skyder: { skade: 20, raekkevidde: 9.5, pause: 1.8, modBygning: 1.5 } },
};
export default hangarskib;
