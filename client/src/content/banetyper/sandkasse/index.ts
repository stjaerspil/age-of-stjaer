import { SPILLER, type Banetype } from '../../../core/indhold';

/** Sandkassen: ingen fjender, man bygger bare. Spillet slutter ikke af sig selv. */
const sandkasse: Banetype = {
  navn: 'sandkasse',
  valider: () => [],
  start: () => {},
  trin: () => {},
  resultat: (v) => (v.hjerter(SPILLER).length === 0 ? 'tabt' : 'igang'),
};
export default sandkasse;
