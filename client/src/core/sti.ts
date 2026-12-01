/**
 * Stifinding på ternkortet (A*), med skridt til alle otte naboer.
 * Et skråt skridt må ikke skære et hjørne: begge de lige naboer skal kunne betrædes.
 * Ingen Phaser og intet DOM her.
 */
export type Tern = [kol: number, raek: number];

export interface StiOpgave {
  /** Kortets størrelse (n x n). */
  n: number;
  start: Tern;
  /** Prisen for at træde ind på et tern. Infinity betyder, at det ikke kan betrædes. */
  pris(kol: number, raek: number): number;
  /** Er vi fremme? */
  maal(kol: number, raek: number): boolean;
  /** Et skøn over den resterende vej, som aldrig er for stort (fx afstanden til målet). */
  skoen(kol: number, raek: number): number;
  /** Højst så mange tern undersøges. Så gives op (null), som om målet ikke kan nås. */
  maksSoeg?: number;
}

const SKRAA = Math.SQRT2;
const NABOER: [number, number, number][] = [
  [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
  [1, 1, SKRAA], [1, -1, SKRAA], [-1, 1, SKRAA], [-1, -1, SKRAA],
];

/**
 * Den billigste vej fra start til et mål-tern. Svaret er ternene efter start, til og med målet.
 * Er start selv et mål, fås en tom vej. Kan målet ikke nås, fås null.
 */
export function findSti(o: StiOpgave): Tern[] | null {
  const { n } = o;
  const startI = o.start[1] * n + o.start[0];
  if (o.maal(o.start[0], o.start[1])) return [];
  const g = new Float64Array(n * n).fill(Infinity);
  const fra = new Int32Array(n * n).fill(-1);
  const lukket = new Uint8Array(n * n);
  const koe = new Hob();
  g[startI] = 0;
  koe.saet(startI, o.skoen(o.start[0], o.start[1]));

  let undersoegt = 0;
  const maks = o.maksSoeg ?? Infinity;
  while (koe.stoerrelse > 0) {
    const i = koe.tag();
    if (lukket[i]) continue;
    lukket[i] = 1;
    if (++undersoegt > maks) return null;
    const k = i % n;
    const r = (i - k) / n;
    if (i !== startI && o.maal(k, r)) {
      const sti: Tern[] = [];
      for (let j = i; j !== startI; j = fra[j]) sti.push([j % n, Math.floor(j / n)]);
      return sti.reverse();
    }
    for (const [dk, dr, skridt] of NABOER) {
      const nk = k + dk;
      const nr = r + dr;
      if (nk < 0 || nr < 0 || nk >= n || nr >= n) continue;
      const ni = nr * n + nk;
      if (lukket[ni]) continue;
      const p = o.pris(nk, nr);
      if (p === Infinity) continue;
      if (dk !== 0 && dr !== 0 && (o.pris(k + dk, r) === Infinity || o.pris(k, r + dr) === Infinity)) continue;
      const ng = g[i] + skridt * p;
      if (ng < g[ni]) {
        g[ni] = ng;
        fra[ni] = i;
        koe.saet(ni, ng + o.skoen(nk, nr));
      }
    }
  }
  return null;
}

/** En lille binær hob (mindste først) af tern-numre med en prioritet. */
class Hob {
  private ider: number[] = [];
  private prio: number[] = [];

  get stoerrelse(): number {
    return this.ider.length;
  }

  saet(id: number, p: number): void {
    const { ider, prio } = this;
    let i = ider.length;
    ider.push(id);
    prio.push(p);
    while (i > 0) {
      const f = (i - 1) >> 1;
      if (prio[f] <= p) break;
      ider[i] = ider[f];
      prio[i] = prio[f];
      i = f;
    }
    ider[i] = id;
    prio[i] = p;
  }

  tag(): number {
    const { ider, prio } = this;
    const top = ider[0];
    const sidsteId = ider.pop()!;
    const sidsteP = prio.pop()!;
    const n = ider.length;
    if (n > 0) {
      let i = 0;
      for (;;) {
        const a = 2 * i + 1;
        if (a >= n) break;
        const b = a + 1;
        const c = b < n && prio[b] < prio[a] ? b : a;
        if (prio[c] >= sidsteP) break;
        ider[i] = ider[c];
        prio[i] = prio[c];
        i = c;
      }
      ider[i] = sidsteId;
      prio[i] = sidsteP;
    }
    return top;
  }
}

/** Afstanden fra et punkt til et rektangel af tern [kol, kol + s) x [raek, raek + s), i tern. 0 indeni. */
export function afstandTilFelt(x: number, y: number, kol: number, raek: number, s: number): number {
  const dx = Math.max(kol - x, 0, x - (kol + s));
  const dy = Math.max(raek - y, 0, y - (raek + s));
  return Math.hypot(dx, dy);
}

/** Alle tern, der kan nås fra startternene, med antal skridt (kun lige skridt). -1 kan ikke nås. */
export function afstande(n: number, start: Tern[], kanGaa: (kol: number, raek: number) => boolean): Int32Array {
  const d = new Int32Array(n * n).fill(-1);
  const koe: number[] = [];
  for (const [k, r] of start) {
    if (k < 0 || r < 0 || k >= n || r >= n) continue;
    const i = r * n + k;
    if (d[i] === -1) {
      d[i] = 0;
      koe.push(i);
    }
  }
  for (let h = 0; h < koe.length; h++) {
    const i = koe[h];
    const k = i % n;
    const r = (i - k) / n;
    for (const [dk, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nk = k + dk;
      const nr = r + dr;
      if (nk < 0 || nr < 0 || nk >= n || nr >= n) continue;
      const ni = nr * n + nk;
      if (d[ni] !== -1 || !kanGaa(nk, nr)) continue;
      d[ni] = d[i] + 1;
      koe.push(ni);
    }
  }
  return d;
}

/** Sammenhængende områder, man kan gå i (lige skridt). Hvert tern får et områdenummer (-1: kan ikke betrædes). */
export function omraader(n: number, kanGaa: (kol: number, raek: number) => boolean): { nr: Int32Array; stoerrelse: number[] } {
  const nr = new Int32Array(n * n).fill(-1);
  const stoerrelse: number[] = [];
  const koe: number[] = [];
  for (let s = 0; s < n * n; s++) {
    if (nr[s] !== -1 || !kanGaa(s % n, Math.floor(s / n))) continue;
    const o = stoerrelse.length;
    nr[s] = o;
    koe.length = 0;
    koe.push(s);
    for (let h = 0; h < koe.length; h++) {
      const i = koe[h];
      const k = i % n;
      const r = (i - k) / n;
      for (const [dk, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nk = k + dk;
        const nr2 = r + dr;
        if (nk < 0 || nr2 < 0 || nk >= n || nr2 >= n) continue;
        const ni = nr2 * n + nk;
        if (nr[ni] !== -1 || !kanGaa(nk, nr2)) continue;
        nr[ni] = o;
        koe.push(ni);
      }
    }
    stoerrelse.push(koe.length);
  }
  return { nr, stoerrelse };
}

/** Et område skal være mindst så stort, før en figur sættes ud i det. Mindre områder er lommer. */
export const MIN_OMRAADE = 16;

/**
 * Ternet, hvor en figur kommer ud ved en bygning på s x s tern. Søger udad i ringe (rækken neden for først).
 * Bedst er et tern højst to ringe ude i et af de foretrukne områder (dem ved borgen) på mindst MIN_OMRAADE tern, så et tern i et
 * foretrukket område, så et tern i ethvert område på mindst MIN_OMRAADE tern, og til sidst det største område.
 */
export function udgangsTern(
  kol: number,
  raek: number,
  s: number,
  n: number,
  omr: { nr: Int32Array; stoerrelse: number[] },
  fri: (k: number, r: number) => boolean,
  foretrukne?: Set<number>,
): Tern | null {
  // Rører borgens område bygningen (de to nærmeste ringe, uanset bygninger), må figuren gå ud i det længere ude,
  // fx uden for mure, som spilleren har bygget om porten. Ellers kun tæt på: ikke på den anden side af en flod.
  let borgTaet = false;
  if (foretrukne) {
    for (let r = raek - 2; r <= raek + s + 1 && !borgTaet; r++) {
      for (let k = kol - 2; k <= kol + s + 1 && !borgTaet; k++) {
        if (k < 0 || r < 0 || k >= n || r >= n) continue;
        const o = omr.nr[r * n + k];
        if (o >= 0 && foretrukne.has(o)) borgTaet = true;
      }
    }
  }
  let bedst: Tern | null = null;
  let point = -1;
  for (let ring = 1; ring <= 8; ring++) {
    for (let r = raek + s - 1 + ring; r >= raek - ring; r--) {
      for (let k = kol - ring; k <= kol + s - 1 + ring; k++) {
        const kant = r === raek - ring || r === raek + s - 1 + ring || k === kol - ring || k === kol + s - 1 + ring;
        if (!kant || k < 0 || r < 0 || k >= n || r >= n || !fri(k, r)) continue;
        const o = omr.nr[r * n + k];
        if (o < 0) continue;
        const stor = omr.stoerrelse[o] >= MIN_OMRAADE;
        // Borgens område tæller kun tæt på bygningen, eller hvis det rører bygningen (se borgTaet).
        const foretrukket = (ring <= 2 || borgTaet) && (foretrukne?.has(o) ?? false);
        // Point: 3 = foretrukket og stort, 2 = foretrukket, 1 = stort, 0 = resten. Inden for samme point vinder
        // det første tern (det nærmeste), undtagen blandt de små områder, hvor det største vinder.
        const p = (foretrukket ? 2 : 0) + (stor ? 1 : 0);
        if (p === 3 || (foretrukne === undefined && stor)) return [k, r];
        const vaerdi = p * 1e9 + (stor ? 0 : omr.stoerrelse[o]);
        if (vaerdi > point) {
          point = vaerdi;
          bedst = [k, r];
        }
      }
    }
  }
  return bedst;
}
