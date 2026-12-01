/**
 * Menuen oven på kortet, uden tekst: billeder, tal og store knapper (mindst 64 punkter), som i designets tavle "Spillet".
 *
 * - Øverst: træ og guld (og hvor mange figurer, der er plads til). Til højre: pause og fart.
 * - Nederst til venstre: det valgte (med antal) og tre gruppeknapper. Nederst til højre: ALLE.
 * - Er en bygning valgt, viser den nederste strimmel de figurer, bygningen laver, med pris.
 * - Banevalg, pause og slut er store kort midt på skærmen.
 *
 * Kun knapper og tryk (click virker med både finger og mus). Ingen hover, højreklik eller tastatur.
 * CSP: ingen style-attributter i HTML. Alt udseende ligger i style.css som klasser.
 */
import type { Pris, Resultat } from '../core/indhold';

import { bygBillede, figurBillede, ikon } from './billeder';

export { bygBillede, figurBillede, ikon };

/** Lyd ved tryk, fra den fælles lydfil (stjaer-lyd.js). Lyd og tale kommer for alvor i fase 8. */
export const lyd = {
  tryk: () => window.StjaerLyd?.tryk(),
  forkert: () => window.StjaerLyd?.forkert(),
};

type Born = (Node | string | null | undefined | false)[];

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, klasse = '', ...born: Born): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (klasse) e.className = klasse;
  for (const b of born) if (b) e.append(b);
  return e;
}

export function billede(src: string, klasse = ''): HTMLImageElement {
  const i = el('img', klasse);
  i.src = src;
  i.alt = '';
  i.draggable = false;
  return i;
}

/** En knap med et billede. aria-label er til skærmlæsere og tests, ikke til børnene. */
export function knap(klasse: string, navn: string, indhold: Born, tryk: () => void): HTMLButtonElement {
  const b = el('button', klasse, ...indhold);
  b.type = 'button';
  b.setAttribute('aria-label', navn);
  b.dataset.knap = navn;
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    tryk();
  });
  return b;
}

/** En pris som tal med ikon for træ og guld. Det, der koster 0, vises ikke. */
export function pris(p: Pris): HTMLElement {
  const ud = el('span', 'pris');
  if (p.trae > 0) ud.append(el('span', 'pris-del', String(p.trae), billede(ikon('trae'))));
  if (p.guld > 0) ud.append(el('span', 'pris-del', String(p.guld), billede(ikon('guld'))));
  return ud;
}

/** En knap på markedet: så meget træ (eller guld) bliver til så meget guld (eller træ). Kun billeder og tal. */
function handelKnap(fra: 'trae' | 'guld', give: number, faa: number, tryk: () => void): HTMLButtonElement {
  const til = fra === 'trae' ? 'guld' : 'trae';
  const side = (r: 'trae' | 'guld', n: number) => el('span', 'handel-side', billede(ikon(r), 'handel-ikon'), el('span', 'handel-tal', String(n)));
  return knap('bt handel', `handel-${fra}`, [side(fra, give), billede(ikon('play'), 'handel-pil'), side(til, faa)], tryk);
}

/** Hold fingeren på knappen et øjeblik. Så kaldes `hold`, og det efterfølgende tryk (click) tæller ikke. */
function holdKnap(b: HTMLButtonElement, hold: () => void, ms = 600): void {
  let ur = 0;
  let holdt = false;
  const stop = () => window.clearTimeout(ur);
  b.addEventListener('pointerdown', () => {
    holdt = false;
    stop();
    ur = window.setTimeout(() => {
      holdt = true;
      hold();
    }, ms);
  });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, stop);
  b.addEventListener(
    'click',
    (e) => {
      if (!holdt) return;
      holdt = false;
      e.stopImmediatePropagation();
    },
    true,
  );
}

/** Knappen, der opgraderer en bygning: bygningen med en stjerne for hvert niveau over det første, og prisen. */
function opgraderKnap(o: { billede: string; niveau: number; pris: Pris }, tryk: () => void): HTMLButtonElement {
  const stjerner = el('span', 'stjerner', ...Array.from({ length: o.niveau - 1 }, () => billede(ikon('stjerne'), 'stjerne')));
  return knap('bt', 'opgrader', [el('span', 'pic-boks', billede(o.billede, 'bygpic')), stjerner, pris(o.pris)], tryk);
}

/** Det, menuen viser. Spillet giver et nyt billede af det hvert billede, og menuen ændrer kun det, der er nyt. */

export interface HudData {
  ressourcer: Pris;
  befolkning: { brugt: number; plads: number };
  valgt: { navn: string | null; antal: number };
  grupper: { navn: string | null; antal: number }[];
  /** Den valgte bygning og de figurer, den laver. */
  bygning: {
    navn: string;
    laver: { navn: string; pris: Pris; kanBetale: boolean; iKoe: number }[];
    faerdig: boolean;
    /** Et marked: giv så meget for at få så meget, og om der er nok træ eller guld at give. */
    marked?: { give: number; faa: number; kan: Record<'trae' | 'guld', boolean> };
    /** En mur eller voldgrav, der kan laves om: billedet af det, den bliver til (port, bro eller lukket igen). */
    port?: { billede: string };
    /** Kan opgraderes: billedet, det næste niveau (stjerner), prisen for det hele (hele muren), og om der er råd til noget. */
    opgrader?: { billede: string; niveau: number; pris: Pris; kanBetale: boolean };
  } | null;
  pause: boolean;
  fart: number;
  /** Byggemenuen: åben eller lukket, hvad der er valgt, og hvad der kan bygges. */
  byg: { aaben: boolean; valgt: string | null; bygninger: { navn: string; pris: Pris; kanBetale: boolean }[] };
  /** Kan den valgte bygning fjernes (skraldespanden vises)? */
  kanFjernes: boolean;
}

export interface HudHandlinger {
  pause(): void;
  fart(): void;
  alle(): void;
  gruppe(i: number): void;
  gemGruppe(i: number): boolean;
  visValgt(): void;
  traen(figur: string): void;
  /** Byt på markedet: giv træ og få guld, eller omvendt. */
  handel(fra: 'trae' | 'guld'): void;
  /** Lav muren om til en port (voldgraven til en bro), eller tilbage igen. */
  port(): void;
  /** Opgradér den valgte bygning (eller muren) ét niveau. */
  opgrader(): void;
  fravaelg(): void;
  aabnByg(): void;
  lukByg(): void;
  vaelgByg(navn: string): void;
  /** Hammeren på skyggen: byg der, hvor skyggen ligger. */
  hammer(): void;
  fjern(): void;
}

export class Hud {
  readonly rod: HTMLElement;
  private readonly tal: { trae: HTMLElement; guld: HTMLElement; folk: HTMLElement };
  private readonly valgtKnap: HTMLButtonElement;
  private readonly valgtBillede: HTMLImageElement;
  private readonly valgtAntal: HTMLElement;
  private readonly gruppeKnapper: { knap: HTMLButtonElement; billede: HTMLImageElement; antal: HTMLElement }[] = [];
  private readonly pauseKnap: HTMLButtonElement;
  private readonly fartKnap: HTMLButtonElement;
  private readonly bund: HTMLElement;
  private readonly strimmel: HTMLElement;
  private readonly laver: HTMLElement;
  /** Ekstra knapper til venstre i bunden og i strimlen (byggeri kommer her). */
  readonly bundHoejre: HTMLElement;
  readonly sideKnapper: HTMLElement;
  private sidst = '';
  private laverNoegle = '';
  private bygNoegle = '';
  private readonly bygStrimmel: HTMLElement;
  private readonly bygKnapper: HTMLElement;
  private readonly fjernKnap: HTMLButtonElement;
  private readonly hammerKnap: HTMLButtonElement;
  /** Menuens størrelse, læst kun når vinduet ændrer sig (ikke i hvert billede). */
  private stoerrelse = { b: 0, h: 0 };
  private readonly maal = () => (this.stoerrelse = { b: this.rod.clientWidth, h: this.rod.clientHeight });

  constructor(
    forælder: HTMLElement,
    private readonly h: HudHandlinger,
  ) {
    this.tal = { trae: el('span', 'tal'), guld: el('span', 'tal'), folk: el('span', 'tal tal-lille') };
    const top = el(
      'div',
      'hud-top',
      el('div', 'ressourcer', billede(ikon('trae'), 'ikon'), this.tal.trae, billede(ikon('guld'), 'ikon'), this.tal.guld, billede(figurBillede('arbejder'), 'ikon ikon-folk'), this.tal.folk),
    );
    this.pauseKnap = knap('knap', 'pause', [billede(ikon('pause'))], () => {
      lyd.tryk();
      h.pause();
    });
    this.fartKnap = knap('knap knap-stor', 'fart', [billede(ikon('hurtig'))], () => {
      lyd.tryk();
      h.fart();
    });
    this.sideKnapper = el('div', 'hud-side', this.pauseKnap, this.fartKnap);

    this.valgtBillede = billede(figurBillede('ridder'), 'fig');
    this.valgtAntal = el('span', 'maerkat');
    this.valgtKnap = knap('firkant valgt-knap', 'valgt', [this.valgtBillede, this.valgtAntal], () => {
      lyd.tryk();
      h.visValgt();
    });
    const grupper = el('div', 'grupper');
    for (let i = 0; i < 3; i++) {
      const b = billede(figurBillede('ridder'), 'fig');
      const antal = el('span', 'maerkat');
      const k = knap('firkant gruppe tom', `gruppe-${i + 1}`, [b, antal], () => h.gruppe(i));
      holdKnap(k, () => {
        if (h.gemGruppe(i)) lyd.tryk();
        else {
          lyd.forkert();
          this.ryst(`gruppe-${i + 1}`);
        }
      });
      grupper.append(k);
      this.gruppeKnapper.push({ knap: k, billede: b, antal });
    }
    const alle = knap('rund alle', 'alle', [billede(ikon('alle'))], () => h.alle());
    const byg = knap('firkant byg-knap', 'byg', [billede(figurBillede('arbejder'), 'fig')], () => {
      lyd.tryk();
      h.aabnByg();
    });
    this.bundHoejre = el('div', 'hud-bund-del', byg, alle);
    this.bund = el('div', 'hud-bund', el('div', 'hud-bund-del', this.valgtKnap, grupper), this.bundHoejre);

    this.laver = el('div', 'strimmel-knapper');
    this.strimmel = el(
      'div',
      'strimmel',
      knap('knap knap-stor', 'tilbage', [billede(ikon('tilbage'))], () => {
        lyd.tryk();
        h.fravaelg();
      }),
      this.laver,
    );
    this.strimmel.hidden = true;

    this.bygKnapper = el('div', 'strimmel-knapper');
    this.bygStrimmel = el(
      'div',
      'strimmel',
      knap('knap knap-stor', 'byg-tilbage', [billede(ikon('tilbage'))], () => {
        lyd.tryk();
        h.lukByg();
      }),
      this.bygKnapper,
    );
    this.bygStrimmel.hidden = true;
    this.fjernKnap = knap('knap knap-stor', 'fjern', [billede(ikon('skrald'))], () => h.fjern());
    this.fjernKnap.hidden = true;
    this.sideKnapper.append(this.fjernKnap);

    // Hammeren følger skyggen på kortet. Først et tryk på den bygger.
    this.hammerKnap = knap('rund hammer', 'hammer', [billede(ikon('byg'))], () => h.hammer());
    this.hammerKnap.hidden = true;

    this.rod = el('div', 'hud', top, this.sideKnapper, this.bund, this.strimmel, this.bygStrimmel, this.hammerKnap);
    forælder.append(this.rod);
    this.maal();
    window.addEventListener('resize', this.maal);
  }

  /** Vis det, der er nyt. */
  opdater(d: HudData): void {
    const noegle = JSON.stringify(d);
    if (noegle === this.sidst) return;
    this.sidst = noegle;
    this.tal.trae.textContent = String(Math.floor(d.ressourcer.trae));
    this.tal.guld.textContent = String(Math.floor(d.ressourcer.guld));
    this.tal.folk.textContent = `${d.befolkning.brugt}/${d.befolkning.plads}`;
    this.tal.folk.classList.toggle('fuld', d.befolkning.brugt >= d.befolkning.plads);

    this.valgtKnap.hidden = d.valgt.antal === 0;
    if (d.valgt.navn) this.valgtBillede.src = figurBillede(d.valgt.navn);
    this.valgtAntal.textContent = String(d.valgt.antal);
    this.valgtAntal.hidden = d.valgt.antal < 2;
    d.grupper.forEach((g, i) => {
      const k = this.gruppeKnapper[i];
      k.knap.classList.toggle('tom', g.antal === 0);
      k.billede.hidden = g.antal === 0;
      if (g.navn) k.billede.src = figurBillede(g.navn);
      k.antal.textContent = String(g.antal);
      k.antal.hidden = g.antal < 2;
    });

    this.pauseKnap.querySelector('img')!.src = ikon(d.pause ? 'play' : 'pause');
    this.fartKnap.querySelector('img')!.src = ikon(d.fart > 1 ? 'langsom' : 'hurtig');
    this.fartKnap.classList.toggle('on', d.fart > 1);

    this.fjernKnap.hidden = !d.kanFjernes;
    const b = d.byg.aaben ? null : d.bygning;
    this.strimmel.hidden = !b;
    this.bygStrimmel.hidden = !d.byg.aaben;
    this.bund.hidden = !!b || d.byg.aaben;
    const bygNoegle = d.byg.bygninger.map((x) => x.navn).join(',');
    if (bygNoegle !== this.bygNoegle) {
      this.bygNoegle = bygNoegle;
      this.bygKnapper.replaceChildren(
        ...d.byg.bygninger.map((x) =>
          knap('bt', `byg-${x.navn}`, [el('span', 'pic-boks', billede(bygBillede(x.navn), 'bygpic')), pris(x.pris)], () => {
            lyd.tryk();
            this.h.vaelgByg(x.navn);
          }),
        ),
      );
    }
    d.byg.bygninger.forEach((x, i) => {
      const k = this.bygKnapper.children[i] as HTMLElement;
      k.classList.toggle('off', !x.kanBetale);
      k.classList.toggle('on', d.byg.valgt === x.navn);
    });
    // Knapperne laves kun, når en anden bygning vælges, så et tryk ikke går tabt, mens tallene skifter.
    const laverNoegle = b ? `${b.navn}:${b.laver.map((f) => f.navn).join(',')}:${b.marked ? 'marked' : ''}:${b.port?.billede ?? ''}:${b.opgrader ? `${b.opgrader.niveau}/${b.opgrader.pris.trae}/${b.opgrader.pris.guld}` : ''}` : '';
    if (laverNoegle !== this.laverNoegle) {
      this.laverNoegle = laverNoegle;
      this.laver.replaceChildren(
        ...(b?.laver ?? []).map((f) => {
          const k = knap('bt', `laver-${f.navn}`, [el('span', 'pic-boks', billede(figurBillede(f.navn), 'fig')), pris(f.pris), el('span', 'maerkat')], () => this.h.traen(f.navn));
          return k;
        }),
        ...(b?.marked ? (['trae', 'guld'] as const).map((fra) => handelKnap(fra, b.marked!.give, b.marked!.faa, () => this.h.handel(fra))) : []),
        ...(b?.port ? [knap('bt', 'port', [el('span', 'pic-boks', billede(b.port.billede, 'byg'))], () => this.h.port())] : []),
        ...(b?.opgrader ? [opgraderKnap(b.opgrader, () => this.h.opgrader())] : []),
      );
    }
    const ok = this.laver.querySelector<HTMLElement>('[data-knap="opgrader"]');
    if (ok && b?.opgrader) ok.classList.toggle('off', !b.opgrader.kanBetale);
    if (b) {
      b.laver.forEach((f, i) => {
        const k = this.laver.children[i] as HTMLElement;
        k.classList.toggle('off', !f.kanBetale || !b.faerdig);
        const m = k.querySelector<HTMLElement>('.maerkat')!;
        m.textContent = String(f.iKoe);
        m.hidden = f.iKoe === 0;
      });
      if (b.marked) {
        (['trae', 'guld'] as const).forEach((fra, i) => {
          const k = this.laver.children[b.laver.length + i] as HTMLElement;
          k.classList.toggle('off', !b.marked!.kan[fra] || !b.faerdig);
        });
      }
    }
  }

  /** Flyt hammeren hen over skyggen (hvert billede), eller skjul den. Grå, når der ikke kan bygges. */
  hammer(p: { x: number; y: number; ok: boolean } | null): void {
    const k = this.hammerKnap;
    const { b, h } = this.stoerrelse;
    // Ligger skyggen uden for skærmen, er der ingen hammer: man skal kunne se, hvor der bygges.
    const synlig = !!p && p.x >= 0 && p.x <= b && p.y >= 0 && p.y <= h + 100;
    k.hidden = !synlig;
    if (!p || !synlig) return;
    // Hammeren holdes fri af menuen foroven, knapperne til højre og strimlen forneden.
    const x = Math.min(Math.max(p.x, 60), b - 160);
    const y = Math.max(Math.min(p.y, h - 260), 150);
    k.style.left = `${Math.round(x)}px`;
    k.style.top = `${Math.round(y)}px`;
    k.classList.toggle('off', !p.ok);
  }

  /** Lad en knap ryste kort (fx når der ikke er råd). */
  ryst(navn: string): void {
    const k = this.rod.querySelector<HTMLElement>(`[data-knap="${navn}"]`);
    if (!k) return;
    k.classList.remove('ryst');
    void k.offsetWidth;
    k.classList.add('ryst');
  }

  /** Tæl tallet op for en ressource kort (fx når der mangler træ). */
  blink(hvad: 'trae' | 'guld' | 'folk'): void {
    const e = this.tal[hvad];
    e.classList.remove('blink');
    void e.offsetWidth;
    e.classList.add('blink');
  }

  luk(): void {
    window.removeEventListener('resize', this.maal);
    this.rod.remove();
  }
}

/** Et kort midt på skærmen (banevalg, pause, slut). Klik ved siden af lukker ikke: man skal vælge en knap. */
export function kort(forælder: HTMLElement, klasse: string, ...born: Born): HTMLElement {
  const k = el('div', `midt-kort ${klasse}`, ...born);
  const bag = el('div', 'bagtaeppe', k);
  forælder.append(bag);
  return bag;
}

export function visBanevalg(forælder: HTMLElement, baner: { navn: string; banetype: string; landskab: string }[], valg: (navn: string) => void): HTMLElement {
  const ikoner: Record<string, string> = { 'vaelt-borgen': 'vaelt', 'hold-stand': 'holdstand', sandkasse: 'sandkasse' };
  const knapper = baner.map((b) =>
    knap(`banekort land-${b.landskab}`, `bane-${b.navn}`, [billede(bygBillede(b.banetype === 'hold-stand' ? 'fjendeport' : b.banetype === 'sandkasse' ? 'hus' : 'fjendeborg'), 'banekort-billede'), billede(ikon(ikoner[b.banetype] ?? 'play'), 'banekort-ikon')], () => {
      lyd.tryk();
      valg(b.navn);
    }),
  );
  return kort(forælder, 'banevalg', el('div', 'banekort-raekke', ...knapper));
}

export function visPause(forælder: HTMLElement, fortsaet: () => void, tilBanevalg: () => void): HTMLElement {
  return kort(
    forælder,
    'pausekort',
    knap('rund gaa', 'fortsaet', [billede(ikon('play'))], () => {
      lyd.tryk();
      fortsaet();
    }),
    knap('knap knap-stor', 'banevalg', [billede(ikon('tilbage'))], () => {
      lyd.tryk();
      tilBanevalg();
    }),
  );
}

export function visSlut(forælder: HTMLElement, resultat: Resultat, igen: () => void, tilBanevalg: () => void): HTMLElement {
  const vundet = resultat === 'vundet';
  const stjerner = el('div', 'stjerner', ...[0, 1, 2].map(() => billede(ikon(vundet ? 'stjerne' : 'stjerne-tom'))));
  const k = kort(
    forælder,
    `slutkort ${vundet ? 'vundet' : 'tabt'}`,
    stjerner,
    el(
      'div',
      'slut-knapper',
      knap('knap knap-stor', 'banevalg', [billede(ikon('tilbage'))], () => {
        lyd.tryk();
        tilBanevalg();
      }),
      knap('rund gaa', 'igen', [billede(ikon('play'))], () => {
        lyd.tryk();
        igen();
      }),
    ),
  );
  k.dataset.resultat = resultat;
  return k;
}
