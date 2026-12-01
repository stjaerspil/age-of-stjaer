/**
 * Ternkortet: et kvadrat af tern, hvor hvert tern har én slags terræn.
 * Ingen Phaser og intet DOM her. Visningen tegner det samme kort isometrisk.
 */
export const TERRAEN = ['graes', 'skov', 'vand', 'vadested', 'bjerg', 'guld', 'lava'] as const;
export type Terraen = (typeof TERRAEN)[number];

/** Standardstørrelsen på et kort (planens afsnit 4). */
export const STANDARD_STOERRELSE = 96;

export class Kort {
  readonly stoerrelse: number;
  private readonly tern: Uint8Array;

  constructor(stoerrelse: number, fyld: Terraen = 'graes') {
    if (!Number.isInteger(stoerrelse) || stoerrelse < 1 || stoerrelse > 256) {
      throw new Error(`Ugyldig kortstørrelse: ${stoerrelse}`);
    }
    this.stoerrelse = stoerrelse;
    this.tern = new Uint8Array(stoerrelse * stoerrelse).fill(TERRAEN.indexOf(fyld));
  }

  indenfor(kol: number, raek: number): boolean {
    return Number.isInteger(kol) && Number.isInteger(raek) && kol >= 0 && raek >= 0 && kol < this.stoerrelse && raek < this.stoerrelse;
  }

  hent(kol: number, raek: number): Terraen {
    if (!this.indenfor(kol, raek)) throw new Error(`Ternet (${kol}, ${raek}) er uden for kortet`);
    return TERRAEN[this.tern[raek * this.stoerrelse + kol]];
  }

  saet(kol: number, raek: number, t: Terraen): void {
    if (!this.indenfor(kol, raek)) throw new Error(`Ternet (${kol}, ${raek}) er uden for kortet`);
    this.tern[raek * this.stoerrelse + kol] = TERRAEN.indexOf(t);
  }

  /** Hvor mange tern der er af hver slags. */
  optael(): Record<Terraen, number> {
    const ud = Object.fromEntries(TERRAEN.map((t) => [t, 0])) as Record<Terraen, number>;
    for (const v of this.tern) ud[TERRAEN[v]]++;
    return ud;
  }
}

/** Et lille, forudsigeligt tilfældighedstal (mulberry32). Samme frø giver altid samme kort. */
export function tilfaeldig(froe: number): () => number {
  let a = froe >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Bløde bakker af tal mellem 0 og 1 (værdistøj), så skov og bjerge ligger i klumper og ikke som peber. */
function stoej(n: number, celle: number, rnd: () => number): (kol: number, raek: number) => number {
  const g = Math.ceil(n / celle) + 2;
  const v = Array.from({ length: g * g }, () => rnd());
  const blød = (t: number) => t * t * (3 - 2 * t);
  return (kol, raek) => {
    const x = kol / celle;
    const y = raek / celle;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = blød(x - x0);
    const fy = blød(y - y0);
    const p = (i: number, j: number) => v[(y0 + j) * g + (x0 + i)];
    const top = p(0, 0) + (p(1, 0) - p(0, 0)) * fx;
    const bund = p(0, 1) + (p(1, 1) - p(0, 1)) * fx;
    return top + (bund - top) * fy;
  };
}

/**
 * Et prøvekort til fase 2: skoven med en snoet flod, vadesteder, skovklumper, et par bjerge med guld
 * og en lysning i midten. De rigtige baner kommer fra Tiled i fase 3.
 */
export function lavProevekort(stoerrelse = STANDARD_STOERRELSE, froe = 7): Kort {
  const n = stoerrelse;
  const kort = new Kort(n);
  const rnd = tilfaeldig(froe);
  const skov = stoej(n, 9, rnd);
  const fin = stoej(n, 3, rnd);
  const bjerg = stoej(n, 14, rnd);
  const midt = (n - 1) / 2;

  for (let r = 0; r < n; r++) {
    for (let k = 0; k < n; k++) {
      const afstand = Math.hypot(k - midt, r - midt) / n;
      const kant = Math.min(k, r, n - 1 - k, n - 1 - r);
      let s = skov(k, r) * 0.75 + fin(k, r) * 0.25;
      if (kant < 3) s += 0.35; // tæt skov langs kanten
      if (afstand < 0.12) s -= 0.5; // lysning i midten, hvor borgen kan stå
      if (s > 0.58) kort.saet(k, r, 'skov');
      if (bjerg(k, r) > 0.78 && afstand > 0.18 && kant >= 3) kort.saet(k, r, 'bjerg');
    }
  }

  // Guld ved foden af bjergene: græs eller skov, der støder op til et bjerg.
  const guld: [number, number][] = [];
  for (let r = 1; r < n - 1; r++) {
    for (let k = 1; k < n - 1; k++) {
      if (kort.hent(k, r) === 'bjerg') continue;
      const ved = [kort.hent(k - 1, r), kort.hent(k + 1, r), kort.hent(k, r - 1), kort.hent(k, r + 1)].includes('bjerg');
      if (ved && rnd() < 0.35) guld.push([k, r]);
    }
  }
  for (const [k, r] of guld) kort.saet(k, r, 'guld');

  // En flod fra den øverste kant til den nederste, to tern bred, med vadesteder hvor man kan gå over.
  let fx = Math.round(n * 0.62);
  for (let r = 0; r < n; r++) {
    fx += Math.round((rnd() - 0.5) * 1.6 + Math.sin(r / 7) * 0.6);
    fx = Math.round(Math.max(n * 0.55, Math.min(n * 0.75, fx)));
    const vade = r % 24 === 12;
    for (let d = 0; d < 2; d++) kort.saet(fx + d, r, vade ? 'vadested' : 'vand');
    if (r % 5 === 0) kort.saet(fx - 1, r, vade ? 'vadested' : 'vand');
  }

  // En lille sø.
  const sx = Math.round(n * 0.25);
  const sy = Math.round(n * 0.7);
  for (let r = sy - 4; r <= sy + 4; r++) {
    for (let k = sx - 5; k <= sx + 5; k++) {
      if (kort.indenfor(k, r) && Math.hypot((k - sx) / 5, (r - sy) / 3.6) < 1) kort.saet(k, r, 'vand');
    }
  }
  return kort;
}
