import { tal, tjekTal, type Evne } from '../../../core/indhold';

/** Løfter: griber en fjende på jorden og smider den `afstand` tern væk fra holdets borg (ørnen fra version 1). */
const loefter: Evne = {
  navn: 'loefter',
  kun: 'figur',
  tjek: (t) => tjekTal(t, { afstand: [2, 20] }),
  loefter: (t) => ({ afstand: tal(t, 'afstand') }),
};
export default loefter;
