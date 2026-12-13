import type { BygningsData } from '../../../core/indhold';

/** Værkstedet laver katapulter (fra version 1). */
const vaerksted: BygningsData = {
  navn: 'vaerksted',
  stoerrelse: 2,
  liv: 400,
  pris: { trae: 150, guld: 50 },
  byggetid: 14,
  kanBygges: true,
  kraever: 'markedsplads',
  kunEn: true,
  evner: { laver: { figurer: ['katapult'] } },
};
export default vaerksted;
