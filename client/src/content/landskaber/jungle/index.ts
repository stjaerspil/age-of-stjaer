import type { Landskab } from '../../../core/indhold';

/** Junglen: store træer med lianer, palmer, bregner og store blomster. Det, landskabet ikke selv tegner, lånes fra skoven. */
const jungle: Landskab = {
  navn: 'jungle',
  terraen: ['graes', 'skov', 'vand', 'vadested', 'bjerg', 'guld'],
  grundlag: 'skoven',
  farver: { kant: ['#45a252', '#3a8c46'], baggrund: '#1f5a2a' },
};
export default jungle;
