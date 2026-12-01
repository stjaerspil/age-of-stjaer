import { tjekTal, type Evne } from '../../../core/indhold';

/** Under jorden: svømmer under alt (terræn, mure og huse), og kan hverken ses som mål eller rammes (jordhajen). */
const underJorden: Evne = {
  navn: 'under-jorden',
  kun: 'figur',
  tjek: (t) => tjekTal(t, {}),
  bevaegelse: { flyver: true },
  usaarlig: true,
};
export default underJorden;
