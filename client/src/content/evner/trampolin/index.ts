import { tal, tjekTal, type Evne } from '../../../core/indhold';

/**
 * Trampolinen: kan en af holdets figurer ikke gå derhen, spilleren har sendt den, går den hen til trampolinen
 * og bliver skudt op til `raekkevidde` tern hen over mure og vand (selve hoppet ligger i Verden).
 */
const trampolin: Evne = {
  navn: 'trampolin',
  kun: 'bygning',
  tjek: (t) => tjekTal(t, { raekkevidde: [2, 16] }),
  trampolin: (t) => ({ raekkevidde: tal(t, 'raekkevidde') }),
};
export default trampolin;
