import type { FigurData } from '../../../core/indhold';

/** T-rex er stor og langsom, tåler meget og bider hårdt. */
const trex: FigurData = {
  navn: 'trex',
  liv: 640,
  fart: 1.1,
  pris: { trae: 30, guld: 180 },
  traeningstid: 16,
  lyd: 'broel',
  evner: { slaar: { skade: 30, pause: 1.4, modBygning: 1 } },
};
export default trex;
