import type { FigurData } from '../../../core/indhold';

/** Bueskytten skyder langt, men tåler ikke så meget. */
const bueskytte: FigurData = {
  navn: 'bueskytte',
  liv: 60,
  fart: 1.9,
  pris: { trae: 40, guld: 30 },
  traeningstid: 8,
  syn: 7,
  evner: { skyder: { skade: 9, raekkevidde: 4, pause: 1.1 } },
};
export default bueskytte;
