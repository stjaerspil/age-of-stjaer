import { tjekTal, type Evne } from '../../../core/indhold';

/** Klatrer over mure og huse, men ikke over vand og bjerge (aben fra version 1). */
const klatrer: Evne = {
  navn: 'klatrer',
  kun: 'figur',
  tjek: (t) => tjekTal(t, {}),
  bevaegelse: { klatrer: true },
};
export default klatrer;
