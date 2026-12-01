import { fjendtlige, tal, tjekTal, type Evne } from '../../../core/indhold';
import type { Figur } from '../../../core/verden';

/** Så mange sekunder går der, før klokken ringer igen for den samme fjende. */
const SAMME_FJENDE = 60;

/**
 * Vagten i udkigstårnet: kommer en fjende inden for `raekkevidde` på vej et sted hen (ikke en vagt, der bare står),
 * ringer klokken, og egne soldater, der hviler inden for `kald` tern af tårnet, går til angreb på den nærmeste.
 * Klokken ringer højst hver `pause` sekunder, og for den samme fjende kun hvert minut, så en fjende, ingen kan nå
 * (fx på en ø), ikke får klokken til at ringe hele tiden.
 * De kaldte soldater går tilbage til deres plads, når fjenden er væk, eller når den løber længere væk end
 * `raekkevidde + kald` fra tårnet, så tårnet ikke tømmes for vagter.
 */
const vagt: Evne = {
  navn: 'vagt',
  kun: 'bygning',
  tjek: (t) => tjekTal(t, { raekkevidde: [2, 16], kald: [1, 16], pause: [1, 60] }),
  trin(v, ting, t) {
    if (ting.slags !== 'bygning' || !ting.faerdig) return;
    const mx = ting.kol + ting.s / 2;
    const my = ting.raek + ting.s / 2;
    const r = tal(t, 'raekkevidde');
    const kald = tal(t, 'kald');
    const nu = v.tid;

    // kaldte soldater, hvis fjende er løbet for langt væk, går hjem
    for (const f of v.figurer) {
      if (f.ur.vagtTaarn !== ting.id) continue;
      const o = f.ordre;
      const m = o.t === 'angrib' ? v.ting(o.maal) : undefined;
      if (!m || m.slags !== 'figur') {
        if (o.t !== 'angrib') delete f.ur.vagtTaarn;
        continue;
      }
      if (Math.hypot(m.x - mx, m.y - my) > r + kald) {
        delete f.ur.vagtTaarn;
        v.flyt([f.id], f.ur.vagtKol, f.ur.vagtRaek);
      }
    }

    if ((ting.ur.klokke ?? 0) > nu) return;
    let maal: Figur | undefined;
    let bedst = r;
    for (const f of v.figurer) {
      // en jordhaj under jorden kan ingen se eller ramme
      if (f.liv <= 0 || !fjendtlige(ting.hold, f.hold) || f.ordre.t === 'hvil' || v.egenskaber(f).usaarlig) continue;
      if ((ting.ur['ringet:' + f.id] ?? 0) > nu) continue;
      const d = Math.hypot(f.x - mx, f.y - my);
      if (d <= bedst) [maal, bedst] = [f, d];
    }
    if (!maal) return;
    ting.ur.klokke = nu + tal(t, 'pause');
    ting.ur['ringet:' + maal.id] = nu + SAMME_FJENDE;
    v.haendelse({ t: 'klokke', id: ting.id, maal: maal.id });
    const soldater = v.figurer.filter((f) => {
      if (f.hold !== ting.hold || f.liv <= 0 || f.ordre.t !== 'hvil') return false;
      const e = v.egenskaber(f);
      return !!e.angreb && !e.samler && !e.bygger && Math.hypot(f.x - mx, f.y - my) <= kald;
    });
    for (const f of soldater) {
      // hjem til den plads, den stod på, når fjenden er væk
      const hjem = { t: 'gaa' as const, kol: Math.floor(f.x), raek: Math.floor(f.y), jagt: false };
      f.ur.vagtTaarn = ting.id;
      f.ur.vagtKol = hjem.kol;
      f.ur.vagtRaek = hjem.raek;
      v.kald(f, maal.id, hjem);
    }
  },
};
export default vagt;
