import type { FigurData } from '../../../core/indhold';

/** Pingvinen glider hurtigt på maven og napper med næbbet (fra designudkastet). */
const pingvin: FigurData = {
  navn: 'pingvin',
  liv: 60,
  fart: 3.4,
  pris: { trae: 0, guld: 60 },
  traeningstid: 7,
  lyd: 'pip',
  evner: { slaar: { skade: 8, pause: 0.8 } },
};
export default pingvin;
