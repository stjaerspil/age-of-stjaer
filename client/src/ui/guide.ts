/**
 * Den guidede første bane (planen afsnit 3): en pegende hånd viser, hvor barnet skal trykke, et skridt ad gangen.
 * Ingen tekst. Hvert skridt har et mål (en figur, et tern, en bygning eller en knap i menuen) og en betingelse,
 * der siger, hvornår det er gjort. Så går hånden videre til næste skridt. Er målet ikke på skærmen
 * (fx en knap, der er skjult, fordi barnet har åbnet noget andet), skjules hånden, til det er der igen.
 *
 * Skridtene: send en arbejder efter træ, byg et hus (byg, huset, jorden, hammeren), byg en kaserne,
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
  /** Flyt kortet, så punktet (designets pixel) er midt på skærmen. */
  vis(wx: number, wy: number): void;
}

/** Målet: en knap, eller et punkt på kortet. Med `vis` flyttes kortet derhen, hvis det ikke kan ses. */
type Maal = { knap: string } | { verden: { x: number; y: number }; vis?: boolean } | null;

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

/**
 * Hvor hånden skal pege for at komme et skridt nærmere en bygning, uanset hvad barnet har trykket på:
 * væk fra en valgt bygning, åbn menuen, vælg bygningen, tryk på jorden, og så hammeren.
 * Er der ikke råd endnu, peger hånden ingen steder (arbejderne samler imens).
 */
function bygMaal(g: GuideSpil, navn: string, sted: { t: Tern | null }): Maal {
  const d = g.v.katalog.bygninger.get(navn);
  if (!d || !g.v.kanBetale(SPILLER, d.pris)) return null;
  const m = g.menu();
  if (!m.aaben) return g.valgt().bygning !== null ? { knap: 'tilbage' } : { knap: 'byg' };
  if (m.valgt !== navn) return { knap: `byg-${navn}` };
  if (m.skygge && g.kanBygge(navn, m.skygge[0], m.skygge[1])) return { knap: 'hammer' };
  if (!sted.t || !g.v.kanPlacere(navn, sted.t[0], sted.t[1])) sted.t = plads(g, navn);
  return sted.t ? { verden: midte(sted.t[0], sted.t[1], d.stoerrelse) } : null;
}

/** Luk det, der dækker bunden af skærmen (byggemenuen eller en valgt bygning), så ALLE og figurerne kan ses. */
function ryd(g: GuideSpil): Maal {
  if (g.menu().aaben) return { knap: 'byg-tilbage' };
  if (g.valgt().bygning !== null) return { knap: 'tilbage' };
  return null;
}

const egenFigur = (g: GuideSpil, id: number, test: (navn: string) => boolean) => {
  const t = g.v.ting(id);
  return !!t && t.slags === 'figur' && t.hold === SPILLER && test(t.navn);
};

/**
 * Skridtene. Hvert skridt har et mål, der hele tiden regnes ud fra det, barnet ser lige nu, så hånden finder vej
 * tilbage, hvis barnet har trykket på noget andet. Et skridt er gjort, når det, det skulle føre til, er sket.
 */
export function guideSkridt(): Skridt[] {
  const husSted = { t: null as Tern | null };
  const kaserneSted = { t: null as Tern | null };
  const ridder = (g: GuideSpil) => g.v.figurer.some((f) => f.hold === SPILLER && f.navn === 'ridder');
  return [
    {
      navn: 'trae',
      maal: (g) => {
        const r = ryd(g);
        if (r) return r;
        const id = g.valgt().figurer.find((x) => egenFigur(g, x, (n) => !!g.v.egenskaber(n).samler));
        const f = id !== undefined ? g.v.ting(id) : g.v.figurer.find((x) => x.hold === SPILLER && g.v.egenskaber(x).samler);
        if (!f || f.slags !== 'figur') return null;
        if (id === undefined) {
          // først en arbejder
          const p = fodpunkt(f);
          return { verden: { x: p.x, y: p.y - 20 } };
        }
        const t = naermesteSkov(g, f.x, f.y);
        return t ? { verden: midte(t[0], t[1]) } : null;
      },
      gjort: (g) => g.v.figurer.some((f) => f.hold === SPILLER && (f.ordre.t === 'saml' || f.ordre.t === 'aflever' || !!f.last)),
    },
    { navn: 'hus', maal: (g) => bygMaal(g, 'hus', husSted), gjort: (g) => egne(g, 'hus').length > 0 },
    { navn: 'kaserne', maal: (g) => bygMaal(g, 'kaserne', kaserneSted), gjort: (g) => egne(g, 'kaserne').length > 0 },
    {
      navn: 'ridder',
      maal: (g) => {
        // Er kasernen revet ned, bygges en ny.
        if (egne(g, 'kaserne').length === 0) return bygMaal(g, 'kaserne', kaserneSted);
        if (g.menu().aaben) return { knap: 'byg-tilbage' };
        const valgt = g.valgt().bygning;
        const kaserne = egne(g, 'kaserne').find((b) => b.id === valgt);
        if (kaserne) return kaserne.faerdig && g.v.kanBetale(SPILLER, g.v.katalog.figurer.get('ridder')!.pris) ? { knap: 'laver-ridder' } : null;
        if (valgt !== null) return { knap: 'tilbage' };
        const b = egne(g, 'kaserne').find((x) => x.faerdig) ?? egne(g, 'kaserne')[0];
        return { verden: midte(b.kol, b.raek, b.s) };
      },
      gjort: (g) => ridder(g) || egne(g, 'kaserne').some((b) => b.koe.some((k) => k.figur === 'ridder')),
    },
    {
      navn: 'angrib',
      maal: (g) => {
        // først når ridderen er færdig
        if (!ridder(g)) return null;
        const r = ryd(g);
        if (r) return r;
        if (!g.valgt().figurer.some((id) => egenFigur(g, id, (n) => n === 'ridder'))) return { knap: 'alle' };
        const b = g.v.bygninger.find((x) => x.hold !== SPILLER && g.v.egenskaber(x).hjerte && x.liv > 0);
        return b ? { verden: midte(b.kol, b.raek, b.s), vis: true } : null;
      },
      // Barnet har selv sendt en ridder mod fjenden (ikke en ridder, der selv har fået øje på en fjende).
      gjort: (g) => g.v.figurer.some((f) => f.hold === SPILLER && f.navn === 'ridder' && f.ordre.t === 'angrib' && !f.ordre.selv),
    },
  ];
}

export class Guide {
  readonly haand: HTMLElement;
  private nr = 0;
  private readonly skridt = guideSkridt();
  /** Lagets størrelse, læst kun når vinduet ændrer sig (ikke i hvert billede). */
  private stoerrelse = { b: 0, h: 0 };
  private readonly maal = () => (this.stoerrelse = { b: this.lag.clientWidth, h: this.lag.clientHeight });
  /** Skridt, hvor kortet allerede er flyttet hen til målet (det sker kun én gang, så barnet selv kan flytte det). */
  private readonly vist = new Set<string>();

  constructor(
    private readonly g: GuideSpil,
    private readonly lag: HTMLElement,
  ) {
    this.haand = el('div', 'guide-haand', billede(ikon('haand')));
    this.haand.hidden = true;
    lag.append(this.haand);
    this.maal();
    window.addEventListener('resize', this.maal);
  }

  /** Skridtet, guiden er nået til (til tests). Efter det sidste er guiden færdig. */
  get skridtNu(): string | null {
    return this.skridt[this.nr]?.navn ?? null;
  }

  /** Kaldes hvert billede: gå videre, hvis skridtet er gjort, og flyt hånden hen over målet. */
  opdater(): void {
    while (this.nr < this.skridt.length && this.skridt[this.nr].gjort(this.g)) this.nr++;
    const s = this.skridt[this.nr];
    const m = s ? s.maal(this.g) : null;
    let p = this.punkt(m);
    const { b, h } = this.stoerrelse;
    const inde = (q: { x: number; y: number } | null) => !!q && q.x >= 0 && q.y >= 0 && q.x <= b && q.y <= h;
    if (s && m && 'verden' in m && m.vis && !inde(p) && !this.vist.has(s.navn)) {
      // Målet er langt væk (fx fjendens borg): kortet flyttes derhen én gang.
      this.vist.add(s.navn);
      this.g.vis(m.verden.x, m.verden.y);
      p = this.punkt(m);
    }
    const synlig = inde(p);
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
    window.removeEventListener('resize', this.maal);
    this.haand.remove();
  }
}
