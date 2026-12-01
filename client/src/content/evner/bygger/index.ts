import { tal, tjekTal, type Evne } from '../../../core/indhold';

/** Bygger bygninger. Fart 1 betyder, at én bygger er bygningens byggetid om det. */
const bygger: Evne = {
  navn: 'bygger',
  kun: 'figur',
  tjek: (t) => tjekTal(t, { fart: [0.1, 10] }),
  bygger: (t) => ({ fart: tal(t, 'fart', 1) }),
};
export default bygger;
