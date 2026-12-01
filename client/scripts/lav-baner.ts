// Laver de første indbyggede baner i client/levels (Tiled-JSON). De rigtige baner tegnes i fase 7.
// Kør fra client/: npm run lav-baner
// Banerne tjekkes af src/content/baner.test.ts ved hvert byg.
import { writeFileSync } from 'node:fs';
import { Kort, tilfaeldig, type Terraen } from '../src/core/kort';
import { skrivTiled, type Bane, type BaneTing } from '../src/core/bane';

function stoej(n: number, celle: number, rnd: () => number): (k: number, r: number) => number {
  const g = Math.ceil(n / celle) + 2;
  const v = Array.from({ length: g * g }, () => rnd());
  const b = (t: number) => t * t * (3 - 2 * t);
  return (k, r) => {
    const x = k / celle;
    const y = r / celle;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const p = (i: number, j: number) => v[(y0 + j) * g + (x0 + i)];
    const top = p(0, 0) + (p(1, 0) - p(0, 0)) * b(x - x0);
    const bund = p(0, 1) + (p(1, 1) - p(0, 1)) * b(x - x0);
    return top + (bund - top) * b(y - y0);
  };
}

/** En skov med skovklumper og tæt skov langs kanten. */
function skov(n: number, froe: number, taethed = 0.62): Kort {
  const kort = new Kort(n);
  const rnd = tilfaeldig(froe);
  const s1 = stoej(n, 9, rnd);
  const s2 = stoej(n, 3, rnd);
  for (let r = 0; r < n; r++) {
    for (let k = 0; k < n; k++) {
      const kant = Math.min(k, r, n - 1 - k, n - 1 - r);
      let s = s1(k, r) * 0.75 + s2(k, r) * 0.25;
      if (kant < 2) s += 0.5;
      if (s > taethed) kort.saet(k, r, 'skov');
    }
  }
  return kort;
}

function cirkel(kort: Kort, kol: number, raek: number, radius: number, t: Terraen): void {
  for (let r = raek - radius; r <= raek + radius; r++) {
    for (let k = kol - radius; k <= kol + radius; k++) {
      if (kort.indenfor(k, r) && Math.hypot(k - kol, r - raek) <= radius) kort.saet(k, r, t);
    }
  }
}

/** Et lille bjerg med guld rundt om foden. */
function guldbjerg(kort: Kort, kol: number, raek: number): void {
  cirkel(kort, kol, raek, 3, 'graes');
  for (let r = raek - 1; r <= raek + 1; r++) for (let k = kol - 1; k <= kol + 1; k++) kort.saet(k, r, 'guld');
  kort.saet(kol, raek, 'bjerg');
  kort.saet(kol + 1, raek, 'bjerg');
}

/** En flod fra top til bund med vadesteder. */
function flod(kort: Kort, x: number, froe: number, vade: number[]): void {
  const rnd = tilfaeldig(froe);
  const n = kort.stoerrelse;
  let fx = x;
  for (let r = 0; r < n; r++) {
    fx = Math.round(Math.max(x - 4, Math.min(x + 4, fx + (rnd() - 0.5) * 1.6)));
    const v = vade.some((vr) => Math.abs(vr - r) <= 1);
    for (let d = 0; d < 2; d++) kort.saet(fx + d, r, v ? 'vadested' : 'vand');
  }
}

function gem(navn: string, bane: Bane): void {
  const sti = new URL(`../levels/${navn}.json`, import.meta.url);
  writeFileSync(sti, JSON.stringify(skrivTiled(bane)) + '\n');
  console.log(`levels/${navn}.json`);
}

const ting = (navn: string, hold: 0 | 1 | 2, kol: number, raek: number): BaneTing => ({ navn, hold, kol, raek });

// 1. Vælt borgen i skoven: 96 x 96, en flod i midten med tre vadesteder, fjendens borg på den anden side.
{
  const n = 96;
  const kort = skov(n, 11);
  flod(kort, 47, 12, [20, 48, 76]);
  cirkel(kort, 15, 48, 10, 'graes');
  cirkel(kort, 81, 48, 9, 'graes');
  // Veje gennem skoven hen til vadestederne.
  for (let k = 15; k <= 81; k++) for (const r of [47, 48, 49]) if (kort.hent(k, r) === 'skov') kort.saet(k, r, 'graes');
  cirkel(kort, 14, 39, 2, 'skov');
  cirkel(kort, 9, 52, 2, 'skov');
  guldbjerg(kort, 21, 55);
  guldbjerg(kort, 85, 41);
  gem('skoven-1-vaelt-borgen', {
    kort,
    banetype: 'vaelt-borgen',
    landskab: 'skoven',
    ting: [ting('borg', 0, 14, 47), ting('fjendeborg', 1, 80, 47), ting('taarn', 1, 77, 44)],
    tal: { trae: 200, guld: 150, arbejdere: 3 },
  });
}

// 2. Hold stand i skoven: 64 x 64, borgen i midten og to fjendeporte i hjørnerne.
{
  const n = 64;
  const kort = skov(n, 21);
  cirkel(kort, 32, 32, 9, 'graes');
  for (let i = 4; i <= 32; i++) {
    for (const d of [-1, 0, 1]) {
      kort.saet(i + d, i, 'graes');
      kort.saet(n - 1 - i + d, n - 1 - i, 'graes');
    }
  }
  cirkel(kort, 6, 6, 4, 'graes');
  cirkel(kort, 57, 57, 4, 'graes');
  cirkel(kort, 38, 25, 2, 'skov');
  cirkel(kort, 25, 38, 2, 'skov');
  guldbjerg(kort, 37, 38);
  gem('skoven-2-hold-stand', {
    kort,
    banetype: 'hold-stand',
    landskab: 'skoven',
    ting: [ting('borg', 0, 31, 31), ting('fjendeport', 1, 5, 5), ting('fjendeport', 1, 57, 57)],
    tal: { trae: 250, guld: 200, arbejdere: 4, boelger: 5 },
  });
}

// 3. Sandkassen: 48 x 48 uden fjender.
{
  const n = 48;
  const kort = skov(n, 31, 0.68);
  cirkel(kort, 24, 24, 8, 'graes');
  cirkel(kort, 30, 18, 2, 'skov');
  guldbjerg(kort, 17, 29);
  gem('skoven-sandkasse', {
    kort,
    banetype: 'sandkasse',
    landskab: 'skoven',
    ting: [ting('borg', 0, 23, 23)],
    tal: { trae: 500, guld: 500, arbejdere: 4 },
  });
}
