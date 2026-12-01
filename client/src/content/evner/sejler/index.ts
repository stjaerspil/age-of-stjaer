import { tjekTal, type Evne } from '../../../core/indhold';

/** Sejler kun på vandet og over vadesteder, aldrig på land (hangarskibet fra version 1). */
const sejler: Evne = {
  navn: 'sejler',
  kun: 'figur',
  tjek: (t) => tjekTal(t, {}),
  bevaegelse: { sejler: true },
};
export default sejler;
