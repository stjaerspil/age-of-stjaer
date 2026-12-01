import { tal, tjekTal, type Evne } from '../../../core/indhold';

/** Skyder på afstand (pile, sten, lyn). Rækkevidden er i tern. */
const skyder: Evne = {
  navn: 'skyder',
  tjek: (t) => tjekTal(t, { skade: [1, 500], pause: [0.2, 10], raekkevidde: [1.5, 12], modBygning: [0, 10, 'valgfri'] }),
  angreb: (t) => ({ skade: tal(t, 'skade'), pause: tal(t, 'pause', 1), raekkevidde: tal(t, 'raekkevidde', 4), modBygning: tal(t, 'modBygning', 1) }),
};
export default skyder;
