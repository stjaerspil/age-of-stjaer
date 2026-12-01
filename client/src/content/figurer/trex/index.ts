import type { FigurData } from '../../../core/indhold';

/** T-rex er stor og langsom, tåler meget og bider hårdt. */
const trex: FigurData = {
  navn: 'trex',
  liv: 520,
  fart: 1.1,
  pris: { trae: 30, guld: 180 },
  traeningstid: 16,
  evner: { slaar: { skade: 30, pause: 1.4, modBygning: 1.5 } },
};
export default trex;
