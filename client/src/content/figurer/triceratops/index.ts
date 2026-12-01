import type { FigurData } from '../../../core/indhold';

/** Triceratopsen stanger med hornene og vælter mure og huse hurtigt. */
const triceratops: FigurData = {
  navn: 'triceratops',
  liv: 300,
  fart: 1.6,
  pris: { trae: 20, guld: 110 },
  traeningstid: 12,
  lyd: 'grynt',
  evner: { slaar: { skade: 16, pause: 1, modBygning: 3 } },
};
export default triceratops;
