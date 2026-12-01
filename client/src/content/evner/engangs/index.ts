import { tjekTal, type Evne } from '../../../core/indhold';

/** Engangs: figuren er væk efter sit første slag (jordhajen sluger én fjende). */
const engangs: Evne = {
  navn: 'engangs',
  kun: 'figur',
  tjek: (t) => tjekTal(t, {}),
  engangs: true,
};
export default engangs;
