import { tal, tjekTal, type Evne } from '../../../core/indhold';

/** Nærkamp: slår det, der står lige ved siden af. */
const slaar: Evne = {
  navn: 'slaar',
  tjek: (t) => tjekTal(t, { skade: [1, 500], pause: [0.2, 10], modBygning: [0, 10, 'valgfri'] }),
  angreb: (t) => ({ skade: tal(t, 'skade'), pause: tal(t, 'pause', 1), raekkevidde: 1, modBygning: tal(t, 'modBygning', 1) }),
};
export default slaar;
