import { fjendtlige, SPILLER, type Banetype, type Svaerhed } from '../../../core/indhold';
import type { Fejl } from '../../../core/bane';
import type { Verden } from '../../../core/verden';
import { holdAngrebIGang, naesteFjende, saetFjendeStyrke, sendAngreb } from '../faelles';

/** Hvor tit fjenden laver en figur, hvornår den første bølge kommer, og hvor mange der bliver hjemme. */
export const VAELT_PLAN: Record<Svaerhed, { lav: number; foerste: number; mellemrum: number; vagter: number; maks: number; store: number }> = {
  let: { lav: 30, foerste: 240, mellemrum: 150, vagter: 1, maks: 6, store: 4 },
  normal: { lav: 22, foerste: 180, mellemrum: 120, vagter: 2, maks: 10, store: 3 },
  svaer: { lav: 15, foerste: 120, mellemrum: 90, vagter: 3, maks: 16, store: 3 },
};

interface Tilstand {
  lavUr: number;
  boelgeUr: number;
  lavet: number;
  boelger: number;
  tankeUr: number;
}
const tilstand = (v: Verden) => v.t.banetype as unknown as Tilstand;

/** Vælt borgen: fjenden har sin egen borg, og man vinder, når alle fjendens borge er væltet. */
const vaeltBorgen: Banetype = {
  navn: 'vaelt-borgen',
  valider(bane, katalog) {
    const fejl: Fejl[] = [];
    if (!bane.ting.some((t) => fjendtlige(SPILLER, t.hold) && katalog.ting(t.navn) && katalog.egenskaber(t.navn).hjerte)) fejl.push({ kode: 'ingen-fjende' });
    return fejl;
  },
  start(v) {
    saetFjendeStyrke(v);
    const p = VAELT_PLAN[v.t.svaerhed];
    // "ro" i banen: så mange sekunders ro før det første angreb (den guidede første bane, så et barn kan nå at lære).
    const ro = Math.max(0, Math.min(1800, v.bane.tal.ro ?? 0));
    const t: Tilstand = { lavUr: p.lav / 2, boelgeUr: Math.max(p.foerste, ro), lavet: 0, boelger: 0, tankeUr: 2 };
    v.t.banetype = { ...t };
  },
  trin(v, dt) {
    const p = VAELT_PLAN[v.t.svaerhed];
    const t = tilstand(v);
    t.lavUr -= dt;
    if (t.lavUr <= 0) {
      t.lavUr = p.lav;
      for (const b of v.bygninger) {
        if (!fjendtlige(SPILLER, b.hold) || !b.faerdig) continue;
        const e = v.egenskaber(b);
        if (!e.hjerte || e.laver.length === 0) continue;
        const antal = v.figurer.filter((f) => f.hold === b.hold).length;
        if (antal < p.maks) v.skabVed(naesteFjende(e.laver, t.lavet++, p.store), b.hold, b);
      }
    }
    t.boelgeUr -= dt;
    if (t.boelgeUr <= 0) {
      t.boelgeUr = p.mellemrum;
      for (const hjem of v.bygninger.filter((b) => fjendtlige(SPILLER, b.hold) && v.egenskaber(b).hjerte)) {
        const egne = v.figurer.filter((f) => f.hold === hjem.hold && !f.ur.angriber);
        egne.sort((a, b) => v.afstand(a, hjem) - v.afstand(b, hjem));
        const afsted = egne.slice(p.vagter);
        if (afsted.length === 0) continue;
        sendAngreb(v, afsted);
        t.boelger++;
        v.haendelse({ t: 'boelge', hold: hjem.hold, nr: t.boelger });
      }
    }
    t.tankeUr -= dt;
    if (t.tankeUr <= 0) {
      t.tankeUr = 2;
      holdAngrebIGang(v);
    }
  },
  resultat(v) {
    if (v.hjerter(SPILLER).length === 0) return 'tabt';
    const fjender = v.bygninger.some((b) => fjendtlige(SPILLER, b.hold) && b.liv > 0 && v.egenskaber(b).hjerte);
    return fjender ? 'igang' : 'vundet';
  },
};
export default vaeltBorgen;
