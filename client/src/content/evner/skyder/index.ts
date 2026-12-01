import { tal, tjekTal, type Evne } from '../../../core/indhold';

/** Skyder på afstand (pile, sten, lyn, kanonkugler). Rækkevidden er i tern. Med `omraade` rammer skuddet alle fjender tæt på målet. */
const skyder: Evne = {
  navn: 'skyder',
  tjek: (t) => tjekTal(t, { skade: [1, 500], pause: [0.2, 10], raekkevidde: [1.5, 12], modBygning: [0, 10, 'valgfri'], omraade: [0.5, 3, 'valgfri'] }),
  angreb: (t) => ({ skade: tal(t, 'skade'), pause: tal(t, 'pause', 1), raekkevidde: tal(t, 'raekkevidde', 4), modBygning: tal(t, 'modBygning', 1), ...(t.omraade !== undefined ? { omraade: tal(t, 'omraade') } : {}) }),
};
export default skyder;
