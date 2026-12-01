import type { FigurData } from '../../../core/indhold';

/** Fjendens boss: en kæmpe trold med krone, der kommer med den sidste bølge. Langsom, men meget stærk. */
const kaempetrold: FigurData = {
  navn: 'kaempetrold',
  liv: 1000,
  fart: 0.9,
  pris: { trae: 0, guld: 0 },
  traeningstid: 30,
  syn: 7,
  // tegnet halvanden gang så stor, med krone; trykfeltet går helt op til kronen
  stoerrelse: 1.7,
  lyd: 'broel',
  evner: { slaar: { skade: 40, pause: 1.8, modBygning: 1.5 } },
};
export default kaempetrold;
