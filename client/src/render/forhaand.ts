/**
 * Forhåndsbilledet af en bane: et lille, skråt kort tegnet af spillet selv ud fra banens terræn og ting.
 * Bruges på banekortene på startskærmen (og senere som det billede, børnenes baner sendes til portalen med).
 * Terrænet tegnes i landskabets farver, og borge og porte tegnes med deres rigtige tegninger ovenpå.
 */
import type { Bane } from '../core/bane';
import type { Katalog } from '../core/indhold';
import type { Terraen } from '../core/kort';

/** Farverne pr. terræn i hvert landskab. Mangler et landskab eller en farve, bruges skovens. */
const SKOVEN: Record<Terraen, string> = {
  graes: '#8fd15c',
  skov: '#3f9a3a',
  vand: '#4fb6ea',
  vadested: '#86d0ee',
  bjerg: '#9d968a',
  guld: '#ffcf33',
  lava: '#ff7a2e',
};
const FARVER: Record<string, Partial<Record<Terraen, string>>> = {
  sne: { graes: '#f4f8fb', skov: '#2f8a4a', vand: '#7fc8ec', vadested: '#cfeaf7', bjerg: '#b9b3a7' },
  vulkan: { graes: '#b4aa9a', skov: '#6b5a3a', bjerg: '#5c544f' },
  jungle: { graes: '#4fae5a', skov: '#25703a', vand: '#3fb8c4', vadested: '#7fd3d8' },
  oe: { vand: '#3fa3d9' },
};

export function terraenFarve(landskab: string, t: Terraen): string {
  return FARVER[landskab]?.[t] ?? SKOVEN[t];
}

/** Et ternes størrelse i forhåndsbilledet (bredde; højden er det halve). */
const TW = 6;

/**
 * Tegn banen. `billede(navn)` giver adressen på en bygnings tegning. Lærredet kommer med det samme; bygningerne
 * tegnes ovenpå, når deres tegninger er hentet.
 */
export function tegnForhaand(bane: Bane, katalog: Katalog, billede: (navn: string) => string): HTMLCanvasElement {
  return tegn(bane, katalog, billede).c;
}

/** Tegn banen, og giv lærredet, når bygningerne også er tegnet (til billedet, der sendes til portalen). */
export async function tegnForhaandKlar(bane: Bane, katalog: Katalog, billede: (navn: string) => string): Promise<HTMLCanvasElement> {
  const { c, klar } = tegn(bane, katalog, billede);
  await klar;
  return c;
}

function tegn(bane: Bane, katalog: Katalog, billede: (navn: string) => string): { c: HTMLCanvasElement; klar: Promise<unknown> } {
  const n = bane.kort.stoerrelse;
  const th = TW / 2;
  const c = document.createElement('canvas');
  c.width = n * TW;
  c.height = n * th + 6;
  const g = c.getContext('2d');
  if (!g) return { c, klar: Promise.resolve() };
  const venter: Promise<void>[] = [];
  const P = (k: number, r: number) => ({ x: ((k - r) * TW) / 2 + (n * TW) / 2, y: ((k + r) * th) / 2 });
  // kortets kant (jord under græsset), som i spillet
  g.fillStyle = '#9b6a3c';
  const v = P(0, n);
  const b = P(n, n);
  const h = P(n, 0);
  g.beginPath();
  g.moveTo(v.x, v.y);
  g.lineTo(b.x, b.y);
  g.lineTo(h.x, h.y);
  g.lineTo(h.x, h.y + 6);
  g.lineTo(b.x, b.y + 6);
  g.lineTo(v.x, v.y + 6);
  g.fill();
  for (let r = 0; r < n; r++) {
    for (let k = 0; k < n; k++) {
      const t = bane.kort.hent(k, r);
      const p = P(k, r);
      g.fillStyle = terraenFarve(bane.landskab, t);
      // lidt større end ternet, så der ikke kommer sprækker
      g.beginPath();
      g.moveTo(p.x, p.y - 0.3);
      g.lineTo(p.x + TW / 2 + 0.3, p.y + th / 2);
      g.lineTo(p.x, p.y + th + 0.3);
      g.lineTo(p.x - TW / 2 - 0.3, p.y + th / 2);
      g.fill();
    }
  }
  // bygningerne: de bageste først
  const ting = [...bane.ting].sort((a, b) => a.kol + a.raek - (b.kol + b.raek));
  for (const t of ting) {
    const d = katalog.bygninger.get(t.navn);
    if (!d) continue;
    const img = new Image();
    let tegnet = () => {};
    venter.push(new Promise<void>((ok) => (tegnet = ok)));
    img.addEventListener('error', () => tegnet());
    img.addEventListener('load', () => {
      const s = d.stoerrelse;
      const top = P(t.kol, t.raek);
      // tegningerne er lavet til et tern på 64 punkter; her er ternet TW, men lidt større, så de kan ses
      const skala = (TW / 64) * 4;
      const w = img.naturalWidth * skala;
      const hh = img.naturalHeight * skala;
      const midt = P(t.kol + s / 2, t.raek + s / 2);
      g.drawImage(img, midt.x - w / 2, Math.min(top.y + (s * th) / 2, midt.y) + th * s * 0.5 - hh * 0.9, w, hh);
      tegnet();
    });
    img.src = billede(t.navn);
  }
  return { c, klar: Promise.all(venter) };
}
