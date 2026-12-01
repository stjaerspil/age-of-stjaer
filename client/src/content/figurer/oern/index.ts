import type { FigurData } from '../../../core/indhold';

/** Ørnen flyver hurtigt og slår hårdt med kløerne, men sjældent. Den gør næsten intet ved bygninger. */
const oern: FigurData = {
  navn: 'oern',
  liv: 110,
  fart: 3.6,
  pris: { trae: 0, guld: 160 },
  traeningstid: 12,
  syn: 8,
  evner: { flyver: {}, slaar: { skade: 40, pause: 3, modBygning: 0.2 } },
};
export default oern;
