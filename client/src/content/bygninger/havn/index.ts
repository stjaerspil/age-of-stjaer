import type { BygningsData } from '../../../core/indhold';

/** Havnen skal ligge lige ved vandet. Her bygges hangarskibe (fra version 1). */
const havn: BygningsData = {
  navn: 'havn',
  stoerrelse: 2,
  liv: 450,
  pris: { trae: 180, guld: 80 },
  byggetid: 16,
  kanBygges: true,
  kraever: 'vaerksted',
  kunEn: true,
  vedVand: true,
  kunHold: 'spiller',
  lyd: 'plask',
  evner: { laver: { figurer: ['hangarskib'] } },
};
export default havn;
