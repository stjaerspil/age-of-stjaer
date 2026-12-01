import { fjendtlige, SPILLER, type Banetype, type Svaerhed } from '../../../core/indhold';
import type { Fejl } from '../../../core/bane';
import type { Figur, Verden } from '../../../core/verden';
import { holdAngrebIGang, naesteFjende, saetFjendeStyrke, sendAngreb } from '../faelles';

/** Hvornår bølgerne kommer, og hvor store de er. Antallet af bølger står i banen ("boelger"), ellers 5. */
export const HOLD_STAND_PLAN: Record<Svaerhed, { foerste: number; mellemrum: number; stoerrelse: (nr: number) => number; store: number }> = {
  let: { foerste: 120, mellemrum: 75, stoerrelse: (nr) => nr + 1, store: 5 },
  normal: { foerste: 90, mellemrum: 60, stoerrelse: (nr) => nr + 2, store: 4 },
  // Svær var umulig (alle bølger på 4 minutter). Nu kan en god spiller vinde, og den giver stadig sved på panden.
  svaer: { foerste: 90, mellemrum: 55, stoerrelse: (nr) => Math.round(1.5 * nr) + 2, store: 3 },
};
export const STANDARD_BOELGER = 5;
/** Bossen (kæmpetrolden) kommer kun med den sidste bølge på baner med mindst så mange bølger, og ikke på "let". */
export const BOSS_FRA_BOELGER = 3;

interface Tilstand {
  /** Bølger der er kommet. */
  nr: number;
  /** Sekunder til næste bølge. */
  ur: number;
  boelger: number;
  lavet: number;
  tankeUr: number;
}
const tilstand = (v: Verden) => v.t.banetype as unknown as Tilstand;

/** Hold stand: fjender kommer i bølger fra en eller flere fjendeporte. Man vinder ved at overleve dem alle. */
const holdStand: Banetype = {
  navn: 'hold-stand',
  valider(bane, katalog) {
    const fejl: Fejl[] = [];
    const porte = bane.ting.filter((t) => fjendtlige(SPILLER, t.hold) && katalog.ting(t.navn) && katalog.egenskaber(t.navn).laver.length > 0);
    if (porte.length === 0) fejl.push({ kode: 'ingen-fjende' });
    return fejl;
  },
  start(v) {
    saetFjendeStyrke(v);
    const boelger = Math.max(1, Math.min(50, Math.round(v.bane.tal.boelger ?? STANDARD_BOELGER)));
    const t: Tilstand = { nr: 0, ur: HOLD_STAND_PLAN[v.t.svaerhed].foerste, boelger, lavet: 0, tankeUr: 2 };
    v.t.banetype = { ...t };
  },
  trin(v, dt) {
    const p = HOLD_STAND_PLAN[v.t.svaerhed];
    const t = tilstand(v);
    if (t.nr < t.boelger) {
      t.ur -= dt;
      if (t.ur <= 0) {
        t.nr++;
        t.ur = p.mellemrum;
        const porte = v.bygninger.filter((b) => fjendtlige(SPILLER, b.hold) && v.egenskaber(b).laver.length > 0);
        const nye: Figur[] = [];
        for (let i = 0; i < p.stoerrelse(t.nr) && porte.length > 0; i++) {
          const port = porte[i % porte.length];
          const navn = t.nr === 1 ? v.egenskaber(port).laver[0] : naesteFjende(v.egenskaber(port).laver, t.lavet, p.store);
          t.lavet++;
          const f = v.skabVed(navn, port.hold, port);
          if (f) nye.push(f);
        }
        // den sidste bølge får bossen med fra den første port, der har en
        const bossPort = t.nr === t.boelger && t.boelger >= BOSS_FRA_BOELGER && v.t.svaerhed !== 'let' ? porte.find((b) => v.egenskaber(b).boss) : undefined;
        const boss = bossPort && v.skabVed(v.egenskaber(bossPort).boss!, bossPort.hold, bossPort);
        if (boss) nye.push(boss);
        sendAngreb(v, nye);
        v.haendelse({ t: 'boelge', hold: porte[0]?.hold ?? 1, nr: t.nr });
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
    const t = tilstand(v);
    // en fjendtlig jordhaj under jorden kan ikke rammes, så den skal ikke holde banen i gang
    const fjender = v.figurer.some((f) => fjendtlige(SPILLER, f.hold) && !v.egenskaber(f).usaarlig);
    return t.nr >= t.boelger && !fjender ? 'vundet' : 'igang';
  },
};
export default holdStand;
