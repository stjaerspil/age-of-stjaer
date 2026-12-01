import type { Landskab } from '../../../core/indhold';

/** Sne og is: hvid sne, graner med sne og frosne søer. Det, landskabet ikke selv tegner, lånes fra skoven. */
const sne: Landskab = {
  navn: 'sne',
  terraen: ['graes', 'skov', 'vand', 'vadested', 'bjerg', 'guld'],
  grundlag: 'skoven',
  farver: { kant: ['#e4eef5', '#cfdde8'], baggrund: '#9fc6dd' },
};
export default sne;
