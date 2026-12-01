/**
 * Dybden på kortet: det, der står længst fremme (størst kol + raek), tegnes øverst.
 * Uden Phaser, så det kan testes.
 */
import { DYBDE_TING } from './tegninger';

/** En bygnings grund: tern kol..kol+s-1 og raek..raek+s-1. */
export interface Grund {
  kol: number;
  raek: number;
  s: number;
}

/** En bygnings dybde: midten af dens grund. Figurer tæt ved får deres dybde efter bygningens flader (figurDybde). */
export function bygningsDybde(b: Grund): number {
  return DYBDE_TING + b.kol + b.raek + b.s - 1;
}

/**
 * Dybden for høj pynt (træer, bjerge) på et tern: foran alt på tern længere tilbage, bag alt på tern længere fremme.
 * Et træ ved siden af en bygnings forreste flade står foran bygningen (bygningsDybde er grundens midte).
 */
export function pyntDybde(kol: number, raek: number): number {
  return DYBDE_TING + kol + raek + 0.7;
}

/**
 * En figurs dybde, når den står i (x, y) i kernens tal: ternet (k, r) går fra k til k + 1, så midten er k + 0,5
 * (se Verden.skab). Som udgangspunkt efter ternene, men står figuren tæt
 * ved en bygning, afgør bygningens to forreste flader, om den er foran eller bagved: foran, når den er nået forbi
 * en af dem, ellers bagved. Ellers kan en figur ved siden af en stor bygning komme til at stå forkert.
 */
export function figurDybde(fx: number, fy: number, bygninger: Iterable<Grund>): number {
  // Regn i ternenes midter, som bygninger og pynt: ternet (k, r) har midten (k, r).
  const x = fx - 0.5;
  const y = fy - 0.5;
  let d = DYBDE_TING + x + y;
  for (const b of bygninger) {
    const k1 = b.kol + b.s - 0.5;
    const r1 = b.raek + b.s - 0.5;
    // Kun bygninger, figuren kan overlappe på skærmen.
    if (x < b.kol - 1.5 || y < b.raek - 1.5 || x > k1 + 1 || y > r1 + 1) continue;
    const bd = bygningsDybde(b);
    if (x >= k1 || y >= r1) d = Math.max(d, bd + 0.01);
    else d = Math.min(d, bd - 0.01);
  }
  return d;
}
