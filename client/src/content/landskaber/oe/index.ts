import type { Landskab } from '../../../core/indhold';

/** Øen: som skoven, men med strand, palmer og hav hele vejen rundt. Det, landskabet ikke selv tegner, lånes fra skoven. */
const oe: Landskab = {
  navn: 'oe',
  terraen: ['graes', 'skov', 'vand', 'vadested', 'bjerg', 'guld'],
  grundlag: 'skoven',
  farver: { kant: ['#f2d98e', '#e0c47a'], baggrund: '#2f7fb8' },
};
export default oe;
