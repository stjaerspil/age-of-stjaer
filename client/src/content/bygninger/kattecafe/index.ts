import type { BygningsData } from '../../../core/indhold';

/** Kattecaféen laver katte, som fjenden ikke kan lade være med at stoppe op og klappe (fra designudkastet). */
const kattecafe: BygningsData = {
  navn: 'kattecafe',
  stoerrelse: 2,
  liv: 300,
  pris: { trae: 100, guld: 40 },
  byggetid: 12,
  kanBygges: true,
  kraever: 'moelle',
  kunEn: true,
  lyd: 'mjav',
  evner: { laver: { figurer: ['kat'] } },
};
export default kattecafe;
