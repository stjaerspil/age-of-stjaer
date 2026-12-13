import type { BygningsData } from '../../../core/indhold';

/** Dinoreden: æg, der klækkes til triceratops, T-rex og flyveøgle. */
const dinorede: BygningsData = {
  navn: 'dinorede',
  stoerrelse: 2,
  liv: 450,
  pris: { trae: 120, guld: 120 },
  byggetid: 16,
  kanBygges: true,
  kraever: 'vaerksted',
  kunEn: true,
  lyd: 'broel',
  evner: { laver: { figurer: ['triceratops', 'trex', 'flyveoegle'] } },
};
export default dinorede;
