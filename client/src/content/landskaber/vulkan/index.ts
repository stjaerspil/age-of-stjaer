import type { Landskab } from '../../../core/indhold';

/** Vulkanen: grå aske, brændte træer og søer af lava. Ingen vand. Det, landskabet ikke selv tegner, lånes fra skoven. */
const vulkan: Landskab = {
  navn: 'vulkan',
  terraen: ['graes', 'skov', 'bjerg', 'guld', 'lava'],
  grundlag: 'skoven',
  farver: { kant: ['#aaa08f', '#958b7b'], baggrund: '#5c544f' },
};
export default vulkan;
