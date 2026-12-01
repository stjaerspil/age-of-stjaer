import { fjendtlige, tal, tjekTal, type Evne } from '../../../core/indhold';

/**
 * En sværm bier (bistadet): fjender inden for rækkevidden bliver stukket og løber væk fra stadet,
 * `afstand` tern ud over rækkevidden. Samme fjende jages højst hver `pause` sekunder: når den kommer igen,
 * har den vænnet sig til bierne et stykke tid, så stadet (og borgen bag det) stadig kan angribes.
 */
const svaerm: Evne = {
  navn: 'svaerm',
  kun: 'bygning',
  tjek: (t) => tjekTal(t, { skade: [1, 100], raekkevidde: [1, 8], pause: [0.5, 20], afstand: [1, 8] }),
  trin(v, ting, t) {
    if (ting.slags !== 'bygning' || !ting.faerdig) return;
    const nu = v.tid;
    const mx = ting.kol + ting.s / 2;
    const my = ting.raek + ting.s / 2;
    const r = tal(t, 'raekkevidde');
    for (const f of v.figurer) {
      // bierne kan ikke stikke en jordhaj under jorden
      if (f.liv <= 0 || !fjendtlige(ting.hold, f.hold) || v.egenskaber(f).usaarlig) continue;
      if ((f.ur.bier ?? 0) > nu) continue;
      const dx = f.x - mx;
      const dy = f.y - my;
      const d = Math.hypot(dx, dy);
      if (d > r) continue;
      v.skade(f, tal(t, 'skade') * v.skadeStyrke(ting.hold));
      f.ur.bier = nu + tal(t, 'pause');
      v.haendelse({ t: 'slag', fra: ting.id, til: f.id });
      // væk fra stadet, i samme retning som fjenden kom fra (lige ud, hvis den står midt på)
      const ud = r + tal(t, 'afstand');
      const [ex, ey] = d > 0.01 ? [dx / d, dy / d] : [1, 0];
      const k = Math.max(0, Math.min(v.kort.stoerrelse - 1, Math.floor(mx + ex * ud)));
      const rr = Math.max(0, Math.min(v.kort.stoerrelse - 1, Math.floor(my + ey * ud)));
      // ligger stedet ikke længere væk (fx ved kanten af kortet), stikkes den bare
      if (f.liv > 0 && Math.hypot(k + 0.5 - mx, rr + 0.5 - my) > r) v.flyt([f.id], k, rr);
    }
  },
};
export default svaerm;
