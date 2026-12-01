import { tal, tjekTal, type Evne } from '../../../core/indhold';

/** Nærkamp: slår det, der står lige ved siden af. Med `omraade` rammer slaget alle fjender tæt på målet (lavabamsen). */
const slaar: Evne = {
  navn: 'slaar',
  tjek: (t) => tjekTal(t, { skade: [1, 500], pause: [0.2, 10], modBygning: [0, 10, 'valgfri'], omraade: [0.5, 3, 'valgfri'] }),
  angreb: (t) => ({ skade: tal(t, 'skade'), pause: tal(t, 'pause', 1), raekkevidde: 1, modBygning: tal(t, 'modBygning', 1), ...(t.omraade !== undefined ? { omraade: tal(t, 'omraade') } : {}) }),
};
export default slaar;
