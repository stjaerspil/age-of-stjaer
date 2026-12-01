import { fjendtlige, tal, tjekTal, type Evne } from '../../../core/indhold';

/**
 * Så sød, at fjender ikke kan lade være med at stoppe op og klappe den (katten fra kattecaféen).
 * Fjendens figurer på jorden inden for rækkevidden står stille i `tid` sekunder. Bagefter kan samme fjende
 * ikke klappe igen før efter `pause` sekunder, så den ikke holdes fast for evigt.
 */
const klappes: Evne = {
  navn: 'klappes',
  kun: 'figur',
  tjek: (t) => tjekTal(t, { raekkevidde: [0.5, 4], tid: [0.5, 10], pause: [1, 30] }),
  trin(v, ting, t) {
    if (ting.slags !== 'figur') return;
    const nu = v.tid;
    for (const f of v.figurer) {
      if (f.liv <= 0 || !fjendtlige(ting.hold, f.hold) || v.egenskaber(f).bevaegelse.flyver) continue;
      if ((f.ur.klappetIgen ?? 0) > nu) continue;
      if (Math.hypot(f.x - ting.x, f.y - ting.y) > tal(t, 'raekkevidde')) continue;
      v.staaStille(f, tal(t, 'tid'));
      f.ur.klappetIgen = nu + tal(t, 'tid') + tal(t, 'pause');
      v.haendelse({ t: 'klap', fra: ting.id, til: f.id });
    }
  },
};
export default klappes;
