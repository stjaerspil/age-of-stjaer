import type { Landskab } from '../../../core/indhold';

/** Floden: som skoven, men med siv på bredden og åkander på vandet. Det, landskabet ikke selv tegner, lånes fra skoven. */
const flod: Landskab = {
  navn: 'flod',
  terraen: ['graes', 'skov', 'vand', 'vadested', 'bjerg', 'guld'],
  grundlag: 'skoven',
};
export default flod;
