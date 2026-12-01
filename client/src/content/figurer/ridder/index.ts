import type { FigurData } from '../../../core/indhold';

/** Ridderen er stærk og slår tæt på. */
const ridder: FigurData = {
  navn: 'ridder',
  liv: 120,
  fart: 1.8,
  pris: { trae: 20, guld: 60 },
  traeningstid: 8,
  evner: { slaar: { skade: 12, pause: 0.8 } },
};
export default ridder;
