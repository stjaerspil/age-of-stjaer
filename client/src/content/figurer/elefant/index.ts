import type { FigurData } from '../../../core/indhold';

/** Krigselefanten på rulleskøjter: stor, stærk og lynhurtig. */
const elefant: FigurData = {
  navn: 'elefant',
  liv: 420,
  fart: 4,
  pris: { trae: 40, guld: 150 },
  traeningstid: 14,
  lyd: 'trompet',
  evner: { slaar: { skade: 26, pause: 1.2, modBygning: 1.5 } },
};
export default elefant;
