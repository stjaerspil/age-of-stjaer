import type { FigurData } from '../../../core/indhold';

/**
 * Pindsvinet ruller sig sammen og triller igennem fjenderne: alle, det kommer tæt på, får et stik
 * (fra designudkastet). Send det tværs igennem en flok. Det slår ikke selv, men fjender, der går til det, stikker sig.
 */
const pindsvin: FigurData = {
  navn: 'pindsvin',
  liv: 90,
  fart: 2.6,
  pris: { trae: 20, guld: 60 },
  traeningstid: 8,
  evner: { ruller: { skade: 14, raekkevidde: 1.5, pause: 1.5 } },
};
export default pindsvin;
