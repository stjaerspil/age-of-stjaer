/**
 * Startskærmen, som i designets tavle "Startskærm og baner":
 * - banekort med et forhåndsbillede af banen, banetypen (vælt borgen eller hold stand) og de stjerner, man har fået.
 *   En bane er låst (hængelås), til banen før den har mindst én stjerne.
 * - sværhedsgrad som én, to og tre stjerner (LET, NORMAL, SVÆR),
 * - FORTSÆT (borg og play), når der er et gemt spil, og en stor grøn SPIL-knap, der starter det valgte banekort,
 * - til højre sandkassen (uden fjender) og samlealbummet.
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
}

export interface StartData {
  baner: StartBane[];
  /** Sandkassens bane, hvis der er en. */
  sandkasse: string | null;
  svaerhed: Svaerhed;
  /** Er der et gemt spil (FORTSÆT)? */
  gemt: boolean;
}

export interface StartHandlinger {
  spil(navn: string, svaerhed: Svaerhed): void;
  svaerhed(s: Svaerhed): void;
  fortsaet(): void;
  /** Åbn samlealbummet. */
  album(): void;
}

const TYPE_IKON: Record<string, string> = { 'vaelt-borgen': 'vaelt', 'hold-stand': 'holdstand', sandkasse: 'sandkasse' };

function stjerneRaekke(antal: number, ialt = 3, klasse = 'start-stjerner'): HTMLElement {
  return el('span', klasse, ...Array.from({ length: ialt }, (_, i) => billede(ikon(i < antal ? 'stjerne' : 'stjerne-tom'))));
}

/** Vis startskærmen. Giver roden, som fjernes, når en bane startes. */
export function visStart(forælder: HTMLElement, d: StartData, h: StartHandlinger): HTMLElement {
  let svaerhed = d.svaerhed;
  // Det valgte kort: den første åbne bane uden stjerner, ellers den første med færre end tre, ellers den første.
  const aabne = d.baner.filter((b) => b.aaben);
  let valgt = (aabne.find((b) => b.stjerner === 0) ?? aabne.find((b) => b.stjerner < 3) ?? aabne[0])?.navn ?? null;

  const kort = d.baner.map((b) => {
    const born = [
      el('span', 'start-billede', b.forhaand),
      el('span', 'start-type', billede(ikon(TYPE_IKON[b.banetype] ?? 'play'))),
      b.aaben ? stjerneRaekke(b.stjerner) : el('span', 'start-stjerner'),
    ];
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
      if (valgt === b.navn) return h.spil(b.navn, svaerhed);
      valgt = b.navn;
      opdater();
    });
    k.dataset.stjerner = String(b.stjerner);
    return k;
  });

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
    if (!valgt) return void lyd.forkert();
    lyd.tryk();
    h.spil(valgt, svaerhed);
  });
  const fortsaet = knap('start-fortsaet', 'fortsaet-gemt', [billede(bygBillede('borg'), 'start-fortsaet-borg'), billede(ikon('play'))], () => {
    lyd.tryk();
    lyd.sig('fortsaet');
    h.fortsaet();
  });
  fortsaet.hidden = !d.gemt;

  const side = el('div', 'start-side');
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
    el('div', 'start-midte', el('div', 'start-gitter rul', ...kort), side),
    el('div', 'start-bund', el('div', 'start-svaerheder', ...svaer), el('div', 'start-gaa', fortsaet, spil)),
  );

  function opdater(): void {
    kort.forEach((k, i) => k.classList.toggle('on', d.baner[i].navn === valgt));
    svaer.forEach((k, i) => k.classList.toggle('on', SVAERHEDER[i] === svaerhed));
    spil.classList.toggle('off', !valgt);
  }
  opdater();
  forælder.append(rod);
  return rod;
}

function ryst(k: HTMLElement): void {
  k.classList.remove('ryst');
  void k.offsetWidth;
  k.classList.add('ryst');
}
