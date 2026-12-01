import type { FigurData } from '../../../core/indhold';

/**
 * Katten slås ikke, men fjender, der kommer tæt på, stopper op og klapper den et stykke tid
 * (fra designudkastet). Send den ud foran fjenden for at holde den hen.
 */
const kat: FigurData = {
  navn: 'kat',
  liv: 60,
  fart: 2.2,
  pris: { trae: 0, guld: 50 },
  traeningstid: 7,
  lyd: 'mjav',
  evner: { klappes: { raekkevidde: 1.5, tid: 4, pause: 6 } },
};
export default kat;
