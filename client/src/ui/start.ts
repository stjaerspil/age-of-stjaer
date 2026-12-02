/**
 * Startskærmen, som i designets tavle "Startskærm og baner":
 * - banekort med et forhåndsbillede af banen, banetypen (vælt borgen eller hold stand) og de stjerner, man har fået.
 *   En bane er låst (hængelås), til banen før den har mindst én stjerne.
 * - sværhedsgrad som én, to og tre stjerner (LET, NORMAL, SVÆR),
 * - FORTSÆT (borg og play), når der er et gemt spil, og en stor grøn SPIL-knap, der starter det valgte banekort,
 * - til højre baneeditoren (pensel), sandkassen (uden fjender) og samlealbummet,
 * - til venstre tre faner: spillets egne baner (borgen), barnets egne baner fra editoren (ansigtet) og de fælles
 *   baner i portalen (alle). En valgt egen bane kan rettes (pensel), smides ud (skraldespand, tryk to gange) og deles
 *   med alle (pil op, fase 10). Delte baner viser, om de venter (timeglas), er godkendt (flueben) eller afvist (kryds).
 *   En fælles bane viser skaberens figur og kan rettes (så bliver den barnets egen, nye bane).
 *
 * Ingen tekst: billeder, stjerner og store knapper (mindst 64 punkter). Kun tryk, ingen hover.
 */
import type { Svaerhed } from '../core/indhold';
import type { DeltStatus } from '../core/faellesbaner';
import { SVAERHEDER, stjernerFor } from '../core/fremskridt';
import { billede, bygBillede, el, ikon, knap, lyd } from './hud';

export interface StartBane {
  navn: string;
  banetype: string;
  landskab: string;
  /** Forhåndsbilledet: et lærred, som spillet har tegnet, eller adressen på portalens billede. */
  forhaand: HTMLCanvasElement | string | null;
  stjerner: number;
  aaben: boolean;
  /** Titlens billeder (adresser), for børnenes baner. */
  titel?: string[];
  /** Delt i portalen: venter, godkendt eller afvist. */
  status?: DeltStatus | null;
  /** Skaberens figur (emoji), for de fælles baner. */
  skaber?: string | null;
  /** Kan deles med alle (barnets egen bane, ikke delt endnu). */
  kanDele?: boolean;
}

export type Fane = 'spillet' | 'boern' | 'alle';
const FANER: readonly Fane[] = ['spillet', 'boern', 'alle'];

/**
 * En telefon (på langs eller på højkant): en iPad er mindst 744 x 1024 punkter. Editoren er for trang på en telefon,
 * så her er der ingen pensel, ingen fane med egne baner og ingen ret-knap. Man kan spille alle andre baner.
 */
export const TELEFON = '(max-width: 600px), (max-height: 500px)';
export function erTelefon(): boolean {
  return typeof matchMedia === 'function' && matchMedia(TELEFON).matches;
}
const STATUS_IKON: Record<DeltStatus, string> = { venter: 'venter', godkendt: 'ok', afvist: 'nej' };

export interface StartData {
  baner: StartBane[];
  /** Sandkassens bane, hvis der er en. */
  sandkasse: string | null;
  svaerhed: Svaerhed;
  /** Er der et gemt spil (FORTSÆT)? */
  gemt: boolean;
  /** Børnenes egne baner fra editoren, nyeste først. */
  egne: StartBane[];
  /** De fælles baner i portalen. */
  delte: StartBane[];
  /** Fanen, der vises. */
  fane: Fane;
  /** Det valgte kort i fanerne (ellers vælges et). */
  valgt?: Partial<Record<Fane, string | null>>;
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
  /** Del en egen bane med alle (gennem portalen). Startskærmen vises igen, når det er gjort. */
  del(navn: string): void;
  /** Barnet har valgt et kort. */
  valgt(f: Fane, navn: string | null): void;
}

const TYPE_IKON: Record<string, string> = { 'vaelt-borgen': 'vaelt', 'hold-stand': 'holdstand', sandkasse: 'sandkasse' };

function stjerneRaekke(antal: number, ialt = 3, klasse = 'start-stjerner'): HTMLElement {
  return el('span', klasse, ...Array.from({ length: ialt }, (_, i) => billede(ikon(i < antal ? 'stjerne' : 'stjerne-tom'))));
}

/** Vis startskærmen. Giver roden, som fjernes, når en bane startes. */
export function visStart(forælder: HTMLElement, d: StartData, h: StartHandlinger): HTMLElement {
  let svaerhed = d.svaerhed;
  const telefon = erTelefon();
  const faneListe = telefon ? FANER.filter((f) => f !== 'boern') : FANER;
  let fane = faneListe.includes(d.fane) ? d.fane : 'spillet';
  /** Det valgte kort i hver fane: den første åbne bane uden stjerner, ellers den første med færre end tre. */
  const foerste = (baner: StartBane[]) => {
    const aabne = baner.filter((b) => b.aaben);
    return (aabne.find((b) => b.stjerner === 0) ?? aabne.find((b) => b.stjerner < 3) ?? aabne[0])?.navn ?? null;
  };
  const findes = (baner: StartBane[], n: string | null | undefined) => (n && baner.some((b) => b.navn === n) ? n : null);
  const valgt: Record<Fane, string | null> = {
    spillet: findes(d.baner, d.valgt?.spillet) ?? foerste(d.baner),
    boern: findes(d.egne, d.valgt?.boern) ?? d.egne[0]?.navn ?? null,
    alle: findes(d.delte, d.valgt?.alle) ?? d.delte[0]?.navn ?? null,
  };
  /** Skraldespanden er trykket én gang på denne bane (et tryk mere smider den ud). */
  let sletKlar: string | null = null;
  const baner = () => (fane === 'spillet' ? d.baner : fane === 'boern' ? d.egne : d.delte);

  const lavKort = (b: StartBane) => {
    const born = [
      el('span', 'start-billede', typeof b.forhaand === 'string' ? billede(b.forhaand) : b.forhaand),
      b.banetype ? el('span', 'start-type', billede(ikon(TYPE_IKON[b.banetype] ?? 'play'))) : null,
      b.aaben ? stjerneRaekke(b.stjerner) : el('span', 'start-stjerner'),
    ];
    if (b.titel?.length) born.push(el('span', 'start-titel', ...b.titel.map((t) => billede(t))));
    if (b.skaber) {
      const s = el('span', 'start-skaber');
      s.textContent = b.skaber;
      born.push(s);
    }
    if (b.status) born.push(el('span', `start-status status-${b.status}`, billede(ikon(STATUS_IKON[b.status]))));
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
      h.valgt(fane, b.navn);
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
      return { navn: b.navn, k, boks: fane !== 'spillet' ? el('div', 'start-kort-boks', k) : k };
    });
    gitter.replaceChildren(...kort.map((x) => x.boks));
    if (fane === 'boern' && kort.length === 0 && !telefon) {
      // Ingen egne baner endnu: et stort kort med penslen, der åbner editoren.
      gitter.append(
        knap('start-kort start-ny', 'ny-bane', [el('span', 'start-billede', billede(ikon('pensel')))], () => {
          lyd.tryk();
          h.editor();
        }),
      );
    }
    if (fane === 'alle' && kort.length === 0) {
      // Ingen fælles baner endnu (eller ingen forbindelse til portalen): et tomt kort med "alle".
      gitter.append(
        knap('start-kort start-ny start-tom', 'ingen-delte', [el('span', 'start-billede', billede(ikon('alle')))], () => {
          lyd.forkert();
        }),
      );
    }
  };

  // Rette, smide ud og dele: små knapper ved det valgte kort i børnenes fane (og rette i de fælles baner).
  const ret = knap('start-handling', 'ret-bane', [billede(ikon('pensel'))], () => {
    const n = valgt[fane];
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
    h.valgt('boern', valgt.boern);
    sletKlar = null;
    visKort();
    opdater();
  });

  const del = knap('start-handling start-del', 'del-bane', [billede(ikon('del'))], () => {
    const n = valgt.boern;
    if (!n || del.classList.contains('sender')) return;
    lyd.tryk();
    del.classList.add('sender');
    h.del(n);
  });

  const faner = faneListe.map((f) =>
    knap('start-fane', `fane-${f}`, [billede(f === 'spillet' ? bygBillede('borg') : ikon(f === 'boern' ? 'ansigt1' : 'alle'))], () => {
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

  const side = el('div', 'start-side');
  if (!telefon) {
    side.append(
      knap('start-sidekort start-pensel', 'editor', [billede(ikon('pensel'))], () => {
        lyd.tryk();
        h.editor();
      }),
    );
  }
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
      // Ret, slet og del sidder på det valgte kort i børnenes fane. I de fælles baner kun ret.
      if (fane === 'boern' && x.navn === v) x.boks.append(ret, slet);
      if (fane === 'alle' && x.navn === v && !telefon) x.boks.append(ret);
    }
    if (fane === 'spillet' || !v) ret.remove();
    if (fane !== 'boern' || !v) slet.remove();
    const kanDele = fane === 'boern' && !!v && !!d.egne.find((b) => b.navn === v)?.kanDele;
    if (kanDele) kort.find((x) => x.navn === v)?.boks.append(del);
    else del.remove();
    slet.classList.toggle('klar', sletKlar !== null && sletKlar === v);
    faner.forEach((k, i) => k.classList.toggle('on', faneListe[i] === fane));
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
