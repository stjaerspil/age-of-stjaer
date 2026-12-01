import type { BygningsData } from '../../../core/indhold';

/** En mur spærrer vejen. Fjenden må vælte den for at komme forbi. Et stykke mur kan laves om til en port for egne figurer. */
const mur: BygningsData = {
  navn: 'mur',
  stoerrelse: 1,
  liv: 300,
  pris: { trae: 10, guld: 0 },
  byggetid: 2,
  kanBygges: true,
  traekkes: true,
  lyd: 'saet',
  evner: { port: {}, opgraderes: { niveauer: 3, trae: 10, guld: 0 } },
};
export default mur;
