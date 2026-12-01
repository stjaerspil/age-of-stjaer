import type { FigurData } from '../../../core/indhold';

/** Enhjørningen heler sine egne med en regnbue og kan også stange lidt. */
const enhjoerning: FigurData = {
  navn: 'enhjoerning',
  liv: 180,
  fart: 2,
  pris: { trae: 0, guld: 140 },
  traeningstid: 12,
  evner: { heler: { styrke: 10, raekkevidde: 3, pause: 1.5 }, slaar: { skade: 8, pause: 1 } },
};
export default enhjoerning;
