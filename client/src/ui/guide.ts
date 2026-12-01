/**
 * Den guidede første bane (planen afsnit 3): en pegende hånd viser, hvor barnet skal trykke, et skridt ad gangen.
 * Ingen tekst. Hvert skridt har et mål (en figur, et tern, en bygning eller en knap i menuen) og en betingelse,
 * der siger, hvornår det er gjort. Så går hånden videre til næste skridt. Er målet ikke på skærmen
 * (fx en knap, der er skjult, fordi barnet har åbnet noget andet), skjules hånden, til det er der igen.
 *
 * Skridtene: vælg en arbejder, send den efter træ, byg et hus (byg, huset, jorden, hammeren), byg en kaserne,
 * lav en ridder, vælg ALLE og send dem mod fjendens borg.
 */
import { SPILLER } from '../core/indhold';
import type { Verden } from '../core/verden';
import type { Tern } from '../core/sti';
import { tileToScreen } from '../render/iso';
import { billede, el, ikon } from './hud';
import { fodpunkt } from './styring';

/** Det, guiden skal kunne se og spørge spillet om. */
export interface GuideSpil {
  readonly v: Verden;
  /** De valgte figurer og den valgte bygning. */
  valgt(): { figurer: readonly number[]; bygning: number | null };
  /** Byggemenuen: åben, og hvad der er valgt i den. Skyggens tern, når der er en. */
  menu(): { aaben: boolean; valgt: string | null; skygge: Tern | null };
  /** Et punkt i verden (designets pixel) som et punkt i spillets lag (CSS-pixel). */
  tilSide(wx: number, wy: number): { x: number; y: number };
  kanBygge(navn: string, kol: number, raek: number): boolean;
}

type Maal = { knap: string } | { verden: { x: number; y: number } } | null;

interface Skridt {
  navn: string;
  maal(g: GuideSpil): Maal;
  gjort(g: GuideSpil): boolean;
}

const midte = (kol: number, raek: number, s = 1) => tileToScreen(kol + (s - 1) / 2, raek + (s - 1) / 2);

function egne(g: GuideSpil, navn: string) {
  return g.v.bygninger.filter((b) => b.hold === SPILLER && b.navn === navn);
}

/** Et frit sted til en bygning tæt på borgen (men ikke lige op ad den), så barnet kan se skyggen og hammeren. */
function plads(g: GuideSpil, navn: string): Tern | null {
  const borg = g.v.hjerter(SPILLER)[0];
  if (!borg) return null;
  for (let d = 3; d < 12; d++) {
    for (const [dk, dr] of [[d, 1], [1, d], [-d, 1], [1, -d], [d, d], [-d, d], [d, -d], [-d, -d]]) {
      const k = borg.kol + dk;
      const r = borg.raek + dr;
      if (g.v.kanPlacere(navn, k, r)) return [k, r];
    }
  }
  return null;
}

/** Det nærmeste tern med skov fra en figur. */
function naermesteSkov(g: GuideSpil, x: number, y: number): Tern | null {
  const kort = g.v.kort;
  let bedst: Tern | null = null;
  let bd = Infinity;
  for (let r = Math.max(0, Math.floor(y) - 15); r < Math.min(kort.stoerrelse, y + 15); r++) {
    for (let k = Math.max(0, Math.floor(x) - 15); k < Math.min(kort.stoerrelse, x + 15); k++) {
      if (kort.hent(k, r) !== 'skov') continue;
      const d = Math.hypot(k + 0.5 - x, r + 0.5 - y);
      if (d < bd) {
        bd = d;
        bedst = [k, r];
      }
    }
  }
  return bedst;
}

/** Byg en bygning: åbn menuen, vælg den, tryk på jorden og så hammeren. Fire skridt. */
function bygSkridt(navn: string): Skridt[] {
  const bygget = (g: GuideSpil) => egne(g, navn).length > 0;
  let sted: Tern | null = null;
  return [
    { navn: `${navn}-menu`, maal: () => ({ knap: 'byg' }), gjort: (g) => g.menu().aaben || bygget(g) },
    { navn: `${navn}-vaelg`, maal: () => ({ knap: `byg-${navn}` }), gjort: (g) => g.menu().valgt === navn || bygget(g) },
    {
      navn: `${navn}-jord`,
      maal: (g) => {
        if (!sted || !g.v.kanPlacere(navn, sted[0], sted[1])) sted = plads(g, navn);
        const s = g.v.katalog.bygninger.get(navn)?.stoerrelse ?? 1;
        return sted ? { verden: midte(sted[0], sted[1], s) } : null;
      },
      gjort: (g) => {
        const m = g.menu();
        return (m.valgt === navn && !!m.skygge && g.kanBygge(navn, m.skygge[0], m.skygge[1])) || bygget(g);
      },
    },
    { navn: `${navn}-hammer`, maal: () => ({ knap: 'hammer' }), gjort: bygget },
  ];
}

/** Vælg en bygning og lav en figur i den. */
function lavSkridt(bygning: string, figur: string): Skridt[] {
  const lavet = (g: GuideSpil) =>
    g.v.figurer.some((f) => f.hold === SPILLER && f.navn === figur) || egne(g, bygning).some((b) => b.koe.some((k) => k.figur === figur));
  return [
    {
      navn: `${bygning}-find`,
      maal: (g) => {
        // Byggemenuen skal lukkes først, ellers kan bygningens knapper ikke ses.
        if (g.menu().aaben) return { knap: 'byg-tilbage' };
        const b = egne(g, bygning).find((x) => x.faerdig) ?? egne(g, bygning)[0];
        return b ? { verden: midte(b.kol, b.raek, b.s) } : null;
      },
      gjort: (g) => {
        const v = g.valgt().bygning;
        return (!g.menu().aaben && v !== null && egne(g, bygning).some((b) => b.id === v && b.faerdig)) || lavet(g);
      },
    },
    { navn: `${bygning}-${figur}`, maal: () => ({ knap: `laver-${figur}` }), gjort: lavet },
  ];
}

export function guideSkridt(): Skridt[] {
  return [
    {
      navn: 'arbejder',
      maal: (g) => {
        const f = g.v.figurer.find((x) => x.hold === SPILLER && g.v.egenskaber(x).samler);
        if (!f) return null;
        const p = fodpunkt(f);
        return { verden: { x: p.x, y: p.y - 20 } };
      },
      gjort: (g) => g.valgt().figurer.some((id) => g.v.ting(id)?.slags === 'figur' && g.v.egenskaber(g.v.ting(id)!).samler),
    },
    {
      navn: 'trae',
      maal: (g) => {
        const id = g.valgt().figurer[0];
        const f = id !== undefined ? g.v.ting(id) : undefined;
        if (!f || f.slags !== 'figur') return null;
        const t = naermesteSkov(g, f.x, f.y);
        return t ? { verden: midte(t[0], t[1]) } : null;
      },
      gjort: (g) => g.v.figurer.some((f) => f.hold === SPILLER && (f.ordre.t === 'saml' || f.ordre.t === 'aflever' || !!f.last)),
    },
    ...bygSkridt('hus'),
    ...bygSkridt('kaserne'),
    ...lavSkridt('kaserne', 'ridder'),
    {
      navn: 'alle',
      maal: (g) => {
        // Først når ridderen er færdig. Er en bygning valgt, skal den væk først, så ALLE kan ses.
        if (!g.v.figurer.some((f) => f.hold === SPILLER && f.navn === 'ridder')) return null;
        return g.valgt().bygning !== null ? { knap: 'tilbage' } : { knap: 'alle' };
      },
      gjort: (g) => g.valgt().figurer.some((id) => g.v.ting(id)?.slags === 'figur' && (g.v.ting(id) as { navn: string }).navn === 'ridder'),
    },
    {
      navn: 'angrib',
      maal: (g) => {
        const b = g.v.bygninger.find((x) => x.hold !== SPILLER && g.v.egenskaber(x).hjerte && x.liv > 0);
        return b ? { verden: midte(b.kol, b.raek, b.s) } : null;
      },
      gjort: (g) => g.v.figurer.some((f) => f.hold === SPILLER && f.ordre.t === 'angrib'),
    },
  ];
}

export class Guide {
  readonly haand: HTMLElement;
  private nr = 0;
  private readonly skridt = guideSkridt();

  constructor(
    private readonly g: GuideSpil,
    private readonly lag: HTMLElement,
  ) {
    this.haand = el('div', 'guide-haand', billede(ikon('haand')));
    this.haand.hidden = true;
    lag.append(this.haand);
  }

  /** Skridtet, guiden er nået til (til tests). Efter det sidste er guiden færdig. */
  get skridtNu(): string | null {
    return this.skridt[this.nr]?.navn ?? null;
  }

  /** Kaldes hvert billede: gå videre, hvis skridtet er gjort, og flyt hånden hen over målet. */
  opdater(): void {
    while (this.nr < this.skridt.length && this.skridt[this.nr].gjort(this.g)) this.nr++;
    const s = this.skridt[this.nr];
    const p = s ? this.punkt(s.maal(this.g)) : null;
    const b = this.lag.clientWidth;
    const h = this.lag.clientHeight;
    const synlig = !!p && p.x >= 0 && p.y >= 0 && p.x <= b && p.y <= h;
    this.haand.hidden = !synlig;
    if (!p || !synlig) return;
    // Hånden står over målet, med fingerspidsen på det.
    this.haand.style.left = `${Math.round(p.x)}px`;
    this.haand.style.top = `${Math.round(p.y)}px`;
  }

  private punkt(m: Maal): { x: number; y: number } | null {
    if (!m) return null;
    if ('verden' in m) return this.g.tilSide(m.verden.x, m.verden.y);
    const k = this.lag.querySelector<HTMLElement>(`[data-knap="${m.knap}"]`);
    if (!k || k.hidden || k.offsetParent === null) return null;
    const r = k.getBoundingClientRect();
    const l = this.lag.getBoundingClientRect();
    return { x: r.left - l.left + r.width / 2, y: r.top - l.top + r.height / 2 };
  }

  luk(): void {
    this.haand.remove();
  }
}
