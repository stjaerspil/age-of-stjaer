/**
 * Fælles hjælp til banetyperne: sværhedsgrad og fjendens angreb.
 * Ligger uden for en mappe med index.ts, så den ikke opdages som en banetype.
 */
import { fjendtlige, SPILLER, type Hold, type Svaerhed } from '../../core/indhold';
import type { Bygning, Figur, Verden } from '../../core/verden';

/** Fjendernes liv og skade ganges med dette. */
export const FJENDE_STYRKE: Record<Svaerhed, { liv: number; skade: number }> = {
  let: { liv: 0.7, skade: 0.6 },
  normal: { liv: 0.9, skade: 0.85 },
  svaer: { liv: 1, skade: 1 },
};

export function saetFjendeStyrke(v: Verden): void {
  for (const hold of [1, 2] as Hold[]) v.t.styrke[hold] = { ...FJENDE_STYRKE[v.t.svaerhed] };
}

/** Send fjender mod spillerens borg. De angriber det, de møder på vejen. */
export function sendAngreb(v: Verden, fs: Figur[]): void {
  const maal = v.hjerter(SPILLER)[0];
  if (!maal) return;
  for (const f of fs) f.ur.angriber = 1;
  v.angrib(
    fs.map((f) => f.id),
    maal.id,
  );
}

/** Angribere, der står og hviler (fx fordi deres mål er væltet), går videre mod det nærmeste af spillerens. */
export function holdAngrebIGang(v: Verden): void {
  for (const f of v.figurer) {
    if (!f.ur.angriber || f.ordre.t !== 'hvil' || !fjendtlige(SPILLER, f.hold)) continue;
    let bedst: Bygning | undefined;
    let bd = Infinity;
    for (const b of v.bygninger) {
      if (b.hold !== SPILLER || b.maksLiv === 0) continue;
      const d = v.afstand(f, b);
      if (d < bd) {
        bd = d;
        bedst = b;
      }
    }
    if (bedst) v.angrib([f.id], bedst.id);
  }
}

/** Den figur, en fjendebygning laver som nummer i: hver tredje er den sidste i listen (fx en trold). */
export function naesteFjende(liste: string[], i: number, store: number): string {
  if (liste.length > 1 && i % store === store - 1) return liste[liste.length - 1];
  return liste[0];
}
