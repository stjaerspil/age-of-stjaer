import { fjendtlige, tal, tjekTal, type Evne } from '../../../core/indhold';
import type { Figur } from '../../../core/verden';

/**
 * Vagten i udkigstårnet: kommer en fjende inden for `raekkevidde`, ringer klokken, og egne soldater, der hviler
 * inden for `kald` tern af tårnet, går til angreb på den nærmeste fjende. Klokken ringer højst hver `pause` sekunder.
 * Arbejdere og soldater, der er i gang med noget andet, forstyrres ikke.
 */
const vagt: Evne = {
  navn: 'vagt',
  kun: 'bygning',
  tjek: (t) => tjekTal(t, { raekkevidde: [2, 16], kald: [1, 16], pause: [1, 60] }),
  trin(v, ting, t) {
    if (ting.slags !== 'bygning' || !ting.faerdig) return;
    if ((ting.ur.klokke ?? 0) > v.tid) return;
    const mx = ting.kol + ting.s / 2;
    const my = ting.raek + ting.s / 2;
    let maal: Figur | undefined;
    let bedst = tal(t, 'raekkevidde');
    for (const f of v.figurer) {
      if (f.liv <= 0 || !fjendtlige(ting.hold, f.hold)) continue;
      const d = Math.hypot(f.x - mx, f.y - my);
      if (d <= bedst) [maal, bedst] = [f, d];
    }
    if (!maal) return;
    ting.ur.klokke = v.tid + tal(t, 'pause');
    v.haendelse({ t: 'klokke', id: ting.id, maal: maal.id });
    const kald = tal(t, 'kald');
    const soldater = v.figurer.filter((f) => {
      if (f.hold !== ting.hold || f.liv <= 0 || f.ordre.t !== 'hvil') return false;
      const e = v.egenskaber(f);
      return !!e.angreb && !e.samler && !e.bygger && Math.hypot(f.x - mx, f.y - my) <= kald;
    });
    if (soldater.length) v.angrib(soldater.map((f) => f.id), maal.id);
  },
};
export default vagt;
