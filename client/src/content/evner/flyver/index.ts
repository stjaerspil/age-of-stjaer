import { tjekTal, type Evne } from '../../../core/indhold';

/** Flyver over alt: skov, vand, bjerge, mure og huse. */
const flyver: Evne = {
  navn: 'flyver',
  kun: 'figur',
  tjek: (t) => tjekTal(t, {}),
  bevaegelse: { flyver: true },
};
export default flyver;
