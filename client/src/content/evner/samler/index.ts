import { tal, tjekTal, type Evne } from '../../../core/indhold';

/** Henter træ og guld og bærer det hjem til et lager. */
const samler: Evne = {
  navn: 'samler',
  kun: 'figur',
  tjek: (t) => tjekTal(t, { baerer: [1, 100], tid: [0.2, 20] }),
  samler: (t) => ({ baerer: tal(t, 'baerer'), tid: tal(t, 'tid') }),
};
export default samler;
