import { tjekTal, type Evne } from '../../../core/indhold';

/** Arbejdere afleverer træ og guld her. */
const lager: Evne = {
  navn: 'lager',
  kun: 'bygning',
  tjek: (t) => tjekTal(t, {}),
  lager: true,
};
export default lager;
