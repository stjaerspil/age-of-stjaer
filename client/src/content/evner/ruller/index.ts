import { fjendtlige, tal, tjekTal, type Evne } from '../../../core/indhold';

/**
 * Ruller igennem fjender (pindsvinet): hver fjendtlig figur på jorden, den kommer tæt på, får et stik.
 * Samme fjende kan først stikkes igen efter `pause` sekunder (af et hvilket som helst pindsvin).
 */
const ruller: Evne = {
  navn: 'ruller',
  kun: 'figur',
  tjek: (t) => tjekTal(t, { skade: [1, 200], raekkevidde: [0.3, 2], pause: [0.2, 10] }),
  trin(v, ting, t) {
    if (ting.slags !== 'figur') return;
    const nu = v.tid;
    for (const f of v.figurer) {
      if (f.liv <= 0 || !fjendtlige(ting.hold, f.hold) || v.egenskaber(f).bevaegelse.flyver) continue;
      if ((f.ur.stukket ?? 0) > nu) continue;
      if (Math.hypot(f.x - ting.x, f.y - ting.y) > tal(t, 'raekkevidde')) continue;
      v.skade(f, tal(t, 'skade') * v.skadeStyrke(ting.hold));
      f.ur.stukket = nu + tal(t, 'pause');
      v.haendelse({ t: 'slag', fra: ting.id, til: f.id });
    }
  },
};
export default ruller;
