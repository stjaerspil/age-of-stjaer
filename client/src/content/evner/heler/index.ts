import { tal, tjekTal, type Evne } from '../../../core/indhold';

/** Heler den mest sårede af sine egne inden for rækkevidden, med en pause imellem. */
const heler: Evne = {
  navn: 'heler',
  tjek: (t) => tjekTal(t, { styrke: [1, 200], raekkevidde: [1, 10], pause: [0.2, 10] }),
  trin(v, ting, t, dt) {
    ting.ur.heler = (ting.ur.heler ?? 0) - dt;
    if (ting.ur.heler > 0 || (ting.slags === 'bygning' && !ting.faerdig)) return;
    const x = ting.slags === 'figur' ? ting.x : ting.kol + ting.s / 2;
    const y = ting.slags === 'figur' ? ting.y : ting.raek + ting.s / 2;
    let bedst: (typeof v.figurer)[number] | undefined;
    for (const f of v.figurer) {
      if (f.hold !== ting.hold || f.liv >= f.maksLiv || f.id === ting.id) continue;
      if (Math.hypot(f.x - x, f.y - y) > tal(t, 'raekkevidde')) continue;
      if (!bedst || f.liv / f.maksLiv < bedst.liv / bedst.maksLiv) bedst = f;
    }
    if (!bedst) return;
    v.hel(bedst, tal(t, 'styrke'));
    v.haendelse({ t: 'heler', fra: ting.id, til: bedst.id });
    ting.ur.heler = tal(t, 'pause', 1);
  },
};
export default heler;
