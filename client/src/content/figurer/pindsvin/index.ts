import type { FigurData } from '../../../core/indhold';

/**
 * Pindsvinet ruller sig sammen og triller igennem fjenderne: alle, det kommer tæt på, får et stik
 * (fra designudkastet). Send det tværs igennem en flok. Det går selv efter fjender, og alle, der står tæt på, stikker sig.
 */
const pindsvin: FigurData = {
  navn: 'pindsvin',
  liv: 90,
  fart: 2.6,
  pris: { trae: 30, guld: 60 },
  traeningstid: 8,
  lyd: 'pip',
  evner: { ruller: { skade: 8, raekkevidde: 1.2, pause: 2 }, slaar: { skade: 6, pause: 1 } },
};
export default pindsvin;
