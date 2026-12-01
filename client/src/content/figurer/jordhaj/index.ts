import type { FigurData } from '../../../core/indhold';

/** Jordhajen fra version 1: svømmer under jorden, sluger én fjende og er så væk. Kan ikke rammes. */
const jordhaj: FigurData = {
  navn: 'jordhaj',
  liv: 1,
  fart: 2.9,
  pris: { trae: 0, guld: 300 },
  traeningstid: 15,
  syn: 8,
  lyd: 'grynt',
  evner: { 'under-jorden': {}, engangs: {}, slaar: { skade: 400, pause: 1, modBygning: 0 } },
};
export default jordhaj;
