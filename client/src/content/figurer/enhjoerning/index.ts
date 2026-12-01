import type { FigurData } from '../../../core/indhold';

/** Enhjørningen heler sine egne med en regnbue. Den kæmper ikke selv, så den bliver hos de sårede. */
const enhjoerning: FigurData = {
  navn: 'enhjoerning',
  liv: 180,
  fart: 2,
  pris: { trae: 0, guld: 140 },
  traeningstid: 12,
  lyd: 'magi',
  evner: { heler: { styrke: 10, raekkevidde: 3, pause: 1.5 } },
};
export default enhjoerning;
