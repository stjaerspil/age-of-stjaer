import { tjekTal, type Evne } from '../../../core/indhold';

/** Holdets hjerte (borgen). Vælter alle hjerter på et hold, har holdet tabt. */
const hjerte: Evne = {
  navn: 'hjerte',
  kun: 'bygning',
  tjek: (t) => tjekTal(t, {}),
  hjerte: true,
};
export default hjerte;
