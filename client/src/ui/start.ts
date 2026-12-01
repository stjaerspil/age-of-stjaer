/**
 * Startskærmen, som i designets tavle "Startskærm og baner":
 * - banekort med et forhåndsbillede af banen, banetypen (vælt borgen eller hold stand) og de stjerner, man har fået.
 *   En bane er låst (hængelås), til banen før den har mindst én stjerne.
 * - sværhedsgrad som én, to og tre stjerner (LET, NORMAL, SVÆR),
 * - FORTSÆT (borg og play), når der er et gemt spil, og en stor grøn SPIL-knap, der starter det valgte banekort,
 * - til højre baneeditoren (pensel), sandkassen (uden fjender) og samlealbummet,
 * - til venstre to faner: spillets egne baner (borgen) og børnenes baner fra editoren (ansigtet). En valgt egen
 *   bane kan rettes (pensel) eller smides ud (skraldespand, tryk to gange).
 *
 * Ingen tekst: billeder, stjerner og store knapper (mindst 64 punkter). Kun tryk, ingen hover.
 */
import type { Svaerhed } from '../core/indhold';
import { SVAERHEDER, stjernerFor } from '../core/fremskridt';
import { billede, bygBillede, el, ikon, knap, lyd } from './hud';

export interface StartBane {
  navn: string;
  banetype: string;
  landskab: string;
  /** Forhåndsbilledet (et lærred, som spillet har tegnet). */
  forhaand: HTMLCanvasElement;
  stjerner: number;
  aaben: boolean;
  /** Titlens billeder (adresser), for børnenes baner. */
  titel?: string[];
}

export type Fane = 'spillet' | 'boern';

export interface StartData {
  baner: StartBane[];
  /** Sandkassens bane, hvis der er en. */
  sandkasse: string | null;
  svaerhed: Svaerhed;
  /** Er der et gemt spil (FORTSÆT)? */
  gemt: boolean;
  /** Børnenes egne baner fra editoren, nyeste først. */
  egne: StartBane[];
  /** Fanen, der vises. */
  fane: Fane;
}

export interface StartHandlinger {
  spil(navn: string, svaerhed: Svaerhed): void;
  svaerhed(s: Svaerhed): void;
  fortsaet(): void;
  /** Åbn samlealbummet. */
  album(): void;
  /** Åbn baneeditoren: med en egen bane (navn), eller med kladden. */
  editor(navn?: string): void;
  /** Smid en egen bane ud. */
  slet(navn: string): void;
  /** Barnet har skiftet fane. */
  fane(f: Fane): void;
}

const TYPE_IKON: Record<string, string> = { 'vaelt-borgen': 'vaelt', 'hold-stand': 'holdstand', sandkasse: 'sandkasse' };

function stjerneRaekke(antal: number, ialt = 3, klasse = 'start-stjerner'): HTMLElement {
  return el('span', klasse, ...Array.from({ length: ialt }, (_, i) => billede(ikon(i < antal ? 'stjerne' : 'stjerne-tom'))));
}

/** Vis startskærmen. Giver roden, som fjernes, når en bane startes. */
export function visStart(forælder: HTMLElement, d: StartData, h: StartHandlinger): HTMLElement {
  let svaerhed = d.svaerhed;
  let fane = d.fane;
  /** Det valgte kort i hver fane: den første åbne bane uden stjerner, ellers den første med færre end tre. */
  const foerste = (baner: StartBane[]) => {
    const aabne = baner.filter((b) => b.aaben);
    return (aabne.find((b) => b.stjerner === 0) ?? aabne.find((b) => b.stjerner < 3) ?? aabne[0])?.navn ?? null;
  };
  const valgt: Record<Fane, string | null> = { spillet: foerste(d.baner), boern: d.egne[0]?.navn ?? null };
  /** Skraldespanden er trykket én gang på denne bane (et tryk mere smider den ud). */
  let sletKlar: string | null = null;
  const baner = () => (fane === 'spillet' ? d.baner : d.egne);

  const lavKort = (b: StartBane) => {
    const born = [
      el('span', 'start-billede', b.forhaand),
      el('span', 'start-type', billede(ikon(TYPE_IKON[b.banetype] ?? 'play'))),
      b.aaben ? stjerneRaekke(b.stjerner) : el('span', 'start-stjerner'),
    ];
    if (b.titel?.length) born.push(el('span', 'start-titel', ...b.titel.map((t) => billede(t))));
    if (!b.aaben) born.push(el('span', 'start-laas', billede(ikon('laas'))));
    const k = knap(`start-kort land-${b.landskab}${b.aaben ? '' : ' laast'}`, `bane-${b.navn}`, born, () => {
      if (!b.aaben) {
        lyd.forkert();
        ryst(k);
        return;
      }
      lyd.tryk();
      lyd.sig(b.banetype);
      // Et tryk på det valgte kort starter det (så små fingre ikke skal finde SPIL-knappen).
      if (valgt[fane] === b.navn) return h.spil(b.navn, svaerhed);
      valgt[fane] = b.navn;
      sletKlar = null;
      opdater();
    });
    k.dataset.stjerner = String(b.stjerner);
    return k;
  };

  const gitter = el('div', 'start-gitter rul');
  let kort: { navn: string; k: HTMLElement; boks: HTMLElement }[] = [];
  const visKort = () => {
    kort = baner().map((b) => {
      const k = lavKort(b);
      return { navn: b.navn, k, boks: fane === 'boern' ? el('div', 'start-kort-boks', k) : k };
    });
    gitter.replaceChildren(...kort.map((x) => x.boks));
    if (fane === 'boern' && kort.length === 0) {
      // Ingen egne baner endnu: et stort kort med penslen, der åbner editoren.
      gitter.append(
        knap('start-kort start-ny', 'ny-bane', [el('span', 'start-billede', billede(ikon('pensel')))], () => {
          lyd.tryk();
          h.editor();
        }),
      );
    }
  };

  // Rette og smide ud: to små knapper ved det valgte kort i børnenes fane.
  const ret = knap('start-handling', 'ret-bane', [billede(ikon('pensel'))], () => {
    const n = valgt.boern;
    if (!n) return;
    lyd.tryk();
    h.editor(n);
  });
  const slet = knap('start-handling start-slet', 'slet-bane', [billede(ikon('skrald'))], () => {
    const n = valgt.boern;
    if (!n) return;
    if (sletKlar !== n) {
      // Første tryk: skraldespanden bliver rød og ryster. Et tryk mere smider banen ud.
      sletKlar = n;
      lyd.forkert();
      ryst(slet);
      opdater();
      return;
    }
    lyd.plop();
    h.slet(n);
    d.egne = d.egne.filter((b) => b.navn !== n);
    valgt.boern = d.egne[0]?.navn ?? null;
    sletKlar = null;
    visKort();
    opdater();
  });

  const faner = (['spillet', 'boern'] as const).map((f) =>
    knap('start-fane', `fane-${f}`, [billede(f === 'spillet' ? bygBillede('borg') : ikon('ansigt1'))], () => {
      lyd.tryk();
      if (fane === f) return;
      fane = f;
      sletKlar = null;
      h.fane(f);
      visKort();
      opdater();
    }),
  );

  const svaer = SVAERHEDER.map((s) =>
    knap('start-svaer', `svaerhed-${s}`, [stjerneRaekke(stjernerFor(s), stjernerFor(s), 'start-svaer-stjerner')], () => {
      lyd.tryk();
      lyd.sig(s);
      svaerhed = s;
      h.svaerhed(s);
      opdater();
    }),
  );

  const spil = knap('start-spil', 'spil', [billede(ikon('play'))], () => {
    const v = valgt[fane];
    if (!v) return void lyd.forkert();
    lyd.tryk();
    h.spil(v, svaerhed);
  });
  const fortsaet = knap('start-fortsaet', 'fortsaet-gemt', [billede(bygBillede('borg'), 'start-fortsaet-borg'), billede(ikon('play'))], () => {
    lyd.tryk();
    lyd.sig('fortsaet');
    h.fortsaet();
  });
  fortsaet.hidden = !d.gemt;

  const side = el(
    'div',
    'start-side',
    knap('start-sidekort start-pensel', 'editor', [billede(ikon('pensel'))], () => {
      lyd.tryk();
      h.editor();
    }),
  );
  if (d.sandkasse) {
    const navn = d.sandkasse;
    side.append(
      knap('start-sidekort', `bane-${navn}`, [billede(ikon('sandkasse'))], () => {
        lyd.tryk();
        lyd.sig('sandkasse');
        h.spil(navn, svaerhed);
      }),
    );
  }

  side.append(
    knap('start-sidekort', 'album', [billede(ikon('album'))], () => {
      lyd.tryk();
      lyd.sig('album');
      h.album();
    }),
  );

  const rod = el(
    'div',
    'start',
    el('div', 'start-midte', el('div', 'start-faner', ...faner), gitter, side),
    el('div', 'start-bund', el('div', 'start-svaerheder', ...svaer), el('div', 'start-gaa', fortsaet, spil)),
  );

  function opdater(): void {
    const v = valgt[fane];
    for (const x of kort) {
      x.k.classList.toggle('on', x.navn === v);
      // Ret og slet sidder på det valgte kort i børnenes fane.
      if (fane === 'boern' && x.navn === v) x.boks.append(ret, slet);
    }
    if (fane !== 'boern' || !v) {
      ret.remove();
      slet.remove();
    }
    slet.classList.toggle('klar', sletKlar !== null && sletKlar === v);
    faner.forEach((k, i) => k.classList.toggle('on', (['spillet', 'boern'] as const)[i] === fane));
    svaer.forEach((k, i) => k.classList.toggle('on', SVAERHEDER[i] === svaerhed));
    spil.classList.toggle('off', !v);
    rod.dataset.fane = fane;
  }
  visKort();
  opdater();
  forælder.append(rod);
  return rod;
}

function ryst(k: HTMLElement): void {
  k.classList.remove('ryst');
  void k.offsetWidth;
  k.classList.add('ryst');
}
