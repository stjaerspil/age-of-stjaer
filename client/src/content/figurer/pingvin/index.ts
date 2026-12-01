import type { FigurData } from '../../../core/indhold';

/** Pingvinen glider hurtigt på maven og napper med næbbet (fra designudkastet). */
const pingvin: FigurData = {
  navn: 'pingvin',
  liv: 70,
  fart: 3.4,
  pris: { trae: 0, guld: 50 },
  traeningstid: 7,
  evner: { slaar: { skade: 9, pause: 0.8 } },
};
export default pingvin;
