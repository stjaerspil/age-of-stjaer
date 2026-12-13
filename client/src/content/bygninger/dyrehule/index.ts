import type { BygningsData } from '../../../core/indhold';

/** Dyrehulen fra version 1: elefanter, drager, aber, ørne, jordhajer og lavabamser, og fra designudkastet pindsvin og pingviner. */
const dyrehule: BygningsData = {
  navn: 'dyrehule',
  stoerrelse: 2,
  liv: 450,
  pris: { trae: 120, guld: 120 },
  byggetid: 16,
  kanBygges: true,
  kraever: 'kaserne',
  kunEn: true,
  evner: { laver: { figurer: ['elefant', 'drage', 'abe', 'oern', 'jordhaj', 'lavabamse', 'pindsvin', 'pingvin'] } },
};
export default dyrehule;
