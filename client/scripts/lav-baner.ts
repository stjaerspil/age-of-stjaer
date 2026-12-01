// Laver de indbyggede baner i client/levels (Tiled-JSON) for alle landskaberne.
// Tallet "nr" i banen er dens plads i banevalget (sandkassen har sin egen knap).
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

/** Fyld en klump (støj) med terræn: alt inden for radius, med en kant, der bølger. */
function klump(kort: Kort, kol: number, raek: number, radius: number, t: Terraen, froe: number, bare?: Terraen[]): void {
  const rnd = tilfaeldig(froe);
  const s = stoej(kort.stoerrelse, 4, rnd);
  for (let r = raek - radius - 3; r <= raek + radius + 3; r++) {
    for (let k = kol - radius - 3; k <= kol + radius + 3; k++) {
      if (!kort.indenfor(k, r)) continue;
      if (bare && !bare.includes(kort.hent(k, r))) continue;
      if (Math.hypot(k - kol, r - raek) <= radius + (s(k, r) - 0.5) * 4) kort.saet(k, r, t);
    }
  }
}

/** En sti på tre tern fra et punkt til et andet (lige stykker), som gør det, den går over, til `t`. */
function sti(kort: Kort, fra: [number, number], til: [number, number], t: Terraen = 'graes', kun: Terraen[] = ['skov']): void {
  const [k0, r0] = fra;
  const [k1, r1] = til;
  const n = Math.max(Math.abs(k1 - k0), Math.abs(r1 - r0));
  for (let i = 0; i <= n; i++) {
    const k = Math.round(k0 + ((k1 - k0) * i) / n);
    const r = Math.round(r0 + ((r1 - r0) * i) / n);
    for (let dr = -1; dr <= 1; dr++) for (let dk = -1; dk <= 1; dk++) if (kort.indenfor(k + dk, r + dr) && kun.includes(kort.hent(k + dk, r + dr))) kort.saet(k + dk, r + dr, t);
  }
}

/** En flod (eller lavaflod) på tværs af kortet, fra venstre kant til højre, med overgange de valgte steder. */
function flodTvaers(kort: Kort, y: number, bredde: number, froe: number, t: Terraen, over: number[], overT: Terraen): void {
  const rnd = tilfaeldig(froe);
  const n = kort.stoerrelse;
  let fy = y;
  for (let k = 0; k < n; k++) {
    fy = Math.round(Math.max(y - 5, Math.min(y + 5, fy + (rnd() - 0.5) * 1.6)));
    const o = over.some((ok) => Math.abs(ok - k) <= 1);
    for (let d = 0; d < bredde; d++) kort.saet(k, fy + d, o ? overT : t);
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
    tal: { nr: 1, trae: 200, guld: 150, arbejdere: 3, ro: 360 },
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
    tal: { nr: 2, trae: 250, guld: 200, arbejdere: 4, boelger: 5 },
  });
}

// 3. Sandkassen: 48 x 48 uden fjender.
{
  const n = 48;
  const kort = skov(n, 31, 0.68);
  cirkel(kort, 24, 24, 8, 'graes');
  cirkel(kort, 30, 18, 2, 'skov');
  guldbjerg(kort, 17, 29);
  // en flod langs den nederste kant med et vadested, så havnen også kan bygges i sandkassen
  flodTvaers(kort, 41, 2, 32, 'vand', [24], 'vadested');
  sti(kort, [24, 30], [24, 40]);
  gem('skoven-sandkasse', {
    kort,
    banetype: 'sandkasse',
    landskab: 'skoven',
    ting: [ting('borg', 0, 23, 23)],
    tal: { nr: 0, trae: 500, guld: 500, arbejdere: 4 },
  });
}

// 3. Floden, hold stand: 72 x 72, en bred flod på tværs med tre vadesteder. Borgen ligger ved floden, så havnen kan bygges.
{
  const n = 72;
  const kort = skov(n, 41);
  flodTvaers(kort, 40, 3, 42, 'vand', [12, 36, 60], 'vadested');
  cirkel(kort, 36, 54, 9, 'graes');
  cirkel(kort, 36, 46, 4, 'graes');
  klump(kort, 22, 58, 3, 'skov', 43, ['graes']);
  guldbjerg(kort, 46, 58);
  // fjendens porte på den anden side, stier ned til vadestederne
  cirkel(kort, 12, 12, 5, 'graes');
  cirkel(kort, 60, 12, 5, 'graes');
  sti(kort, [12, 12], [12, 40]);
  sti(kort, [60, 12], [60, 40]);
  sti(kort, [12, 26], [60, 26]);
  sti(kort, [36, 26], [36, 40]);
  sti(kort, [12, 44], [36, 52]);
  sti(kort, [60, 44], [36, 52]);
  gem('flod-hold-stand', {
    kort,
    banetype: 'hold-stand',
    landskab: 'flod',
    ting: [ting('borg', 0, 35, 53), ting('fjendeport', 1, 11, 11), ting('fjendeport', 1, 59, 11)],
    tal: { nr: 3, trae: 250, guld: 200, arbejdere: 4, boelger: 6 },
  });
}

// 4. Vulkanen, vælt borgen: 80 x 80, aske og brændt skov, en flod af lava med tre broer af land og søer af lava.
{
  const n = 80;
  const kort = skov(n, 51, 0.6);
  flodTvaers(kort, 38, 3, 52, 'lava', [14, 40, 66], 'graes');
  klump(kort, 18, 18, 4, 'lava', 53, ['skov', 'graes']);
  klump(kort, 62, 62, 4, 'lava', 54, ['skov', 'graes']);
  klump(kort, 64, 20, 3, 'bjerg', 55, ['skov', 'graes']);
  klump(kort, 14, 60, 3, 'bjerg', 56, ['skov', 'graes']);
  cirkel(kort, 40, 62, 9, 'graes');
  cirkel(kort, 40, 16, 8, 'graes');
  sti(kort, [40, 62], [14, 42]);
  sti(kort, [40, 62], [40, 42]);
  sti(kort, [40, 62], [66, 42]);
  sti(kort, [14, 36], [40, 16]);
  sti(kort, [40, 36], [40, 16]);
  sti(kort, [66, 36], [40, 16]);
  for (const [k, r] of [[14, 38], [40, 38], [66, 38]] as const) for (let d = -2; d <= 4; d++) for (const dk of [-1, 0, 1]) kort.saet(k + dk, r + d, 'graes');
  guldbjerg(kort, 50, 66);
  guldbjerg(kort, 30, 12);
  gem('vulkan-vaelt-borgen', {
    kort,
    banetype: 'vaelt-borgen',
    landskab: 'vulkan',
    ting: [ting('borg', 0, 39, 61), ting('fjendeborg', 1, 39, 14), ting('taarn', 1, 36, 19), ting('taarn', 1, 43, 19)],
    tal: { nr: 4, trae: 250, guld: 150, arbejdere: 3 },
  });
}

// 5. Sne og is, hold stand: 72 x 72, frosne søer med is at gå over, og fjendeporte i tre hjørner.
{
  const n = 72;
  const kort = skov(n, 61);
  cirkel(kort, 36, 36, 10, 'graes');
  klump(kort, 20, 22, 5, 'vand', 62, ['skov', 'graes']);
  klump(kort, 52, 50, 5, 'vand', 63, ['skov', 'graes']);
  klump(kort, 52, 20, 3, 'bjerg', 64, ['skov', 'graes']);
  for (const [k, r] of [[8, 8], [63, 8], [8, 63]] as const) {
    cirkel(kort, k, r, 4, 'graes');
    sti(kort, [k, r], [36, 36], 'graes', ['skov', 'bjerg']);
  }
  // isen over søerne, så fjenderne kan gå over
  sti(kort, [14, 14], [28, 28], 'vadested', ['vand']);
  sti(kort, [44, 58], [60, 44], 'vadested', ['vand']);
  klump(kort, 28, 42, 2, 'skov', 65, ['graes']);
  guldbjerg(kort, 42, 44);
  gem('sne-hold-stand', {
    kort,
    banetype: 'hold-stand',
    landskab: 'sne',
    ting: [ting('borg', 0, 35, 35), ting('fjendeport', 1, 7, 7), ting('fjendeport', 1, 62, 7), ting('fjendeport', 1, 7, 62)],
    tal: { nr: 5, trae: 300, guld: 250, arbejdere: 4, boelger: 7 },
  });
}

// 6. Junglen, vælt borgen: 96 x 96, tæt jungle, en flod og to fjender med hver sin borg.
{
  const n = 96;
  const kort = skov(n, 71, 0.55);
  flod(kort, 50, 72, [16, 48, 80]);
  cirkel(kort, 20, 76, 10, 'graes');
  cirkel(kort, 80, 18, 8, 'graes');
  cirkel(kort, 80, 78, 8, 'graes');
  sti(kort, [20, 76], [50, 48]);
  sti(kort, [50, 48], [80, 18]);
  sti(kort, [50, 48], [80, 78]);
  sti(kort, [20, 76], [50, 80]);
  sti(kort, [50, 80], [80, 78]);
  sti(kort, [80, 18], [80, 78]);
  klump(kort, 30, 66, 2, 'skov', 73, ['graes']);
  klump(kort, 34, 30, 4, 'bjerg', 74, ['skov']);
  guldbjerg(kort, 12, 70);
  guldbjerg(kort, 86, 24);
  guldbjerg(kort, 86, 72);
  gem('jungle-vaelt-borgen', {
    kort,
    banetype: 'vaelt-borgen',
    landskab: 'jungle',
    ting: [ting('borg', 0, 19, 75), ting('fjendeborg', 1, 79, 17), ting('fjendeborg', 2, 79, 77), ting('taarn', 1, 76, 20), ting('taarn', 2, 76, 80)],
    tal: { nr: 6, trae: 300, guld: 200, arbejdere: 4 },
  });
}

// 7. Øen, vælt borgen: 80 x 80, to øer i havet, forbundet af sandbanker (vadesteder). Havnen er god her.
{
  const n = 80;
  const kort = new Kort(n);
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) kort.saet(k, r, 'vand');
  klump(kort, 26, 52, 20, 'graes', 81);
  klump(kort, 60, 22, 14, 'graes', 82);
  const s = stoej(n, 7, tilfaeldig(83));
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (kort.hent(k, r) === 'graes' && s(k, r) > 0.58 && Math.hypot(k - 24, r - 54) > 9 && Math.hypot(k - 62, r - 20) > 7) kort.saet(k, r, 'skov');
  cirkel(kort, 24, 54, 7, 'graes');
  cirkel(kort, 62, 20, 6, 'graes');
  // sandbankerne mellem øerne
  sti(kort, [38, 40], [52, 30], 'vadested', ['vand']);
  sti(kort, [24, 54], [40, 40], 'graes', ['skov']);
  sti(kort, [50, 31], [62, 20], 'graes', ['skov']);
  guldbjerg(kort, 16, 60);
  guldbjerg(kort, 68, 14);
  klump(kort, 30, 62, 2, 'skov', 84, ['graes']);
  gem('oe-vaelt-borgen', {
    kort,
    banetype: 'vaelt-borgen',
    landskab: 'oe',
    ting: [ting('borg', 0, 23, 53), ting('fjendeborg', 1, 61, 19), ting('taarn', 1, 58, 23)],
    tal: { nr: 7, trae: 300, guld: 250, arbejdere: 4 },
  });
}
