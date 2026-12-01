import { tal, tjekTal, type Evne } from '../../../core/indhold';

/** Giver plads til flere figurer. */
const husly: Evne = {
  navn: 'husly',
  kun: 'bygning',
  tjek: (t) => tjekTal(t, { pladser: [1, 60] }),
  husly: (t) => tal(t, 'pladser'),
};
export default husly;
