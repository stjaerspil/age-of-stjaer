/**
 * Startskærmen (Martin 13/12-2026: "Gør AoS-forsiden mere overskuelig"). Tre trin med ét spørgsmål hver:
 *
 * 1. Forsiden: hvad vil du lave? Fem store kort: eventyret (spillets baner), byg frit (sandkassen), mine baner (editoren
 *    og barnets egne baner), alles baner (de fælles baner i portalen) og albummet. Er der et gemt spil, sidder en grøn
 *    play (FORTSÆT) på eventyret.
 * 2. En liste: eventyret er en sti, hvor banerne ligger i rækkefølge, og ridderen står ved den næste. Mine og alles baner
 *    er et gitter med banekort (mine har først et kort med penslen, der tegner en ny bane).
 * 3. Banen: hvem vil du kæmpe mod? Banens billede og målet (vælt den røde borg eller hold stand ved fjendeporten), og tre
 *    modstandere: én fjenderidder (let), to (normal) og riddere med en kæmpetrold (svær). Et tryk på en modstander starter
 *    banen. Man vinder medaljer: bronze, sølv og guld. En egen bane kan rettes, smides ud og deles herfra.
 *
 * Den fælles tilbage-pil går ét trin tilbage (banen -> listen -> forsiden -> bykortet).
 * Ingen tekst: billeder, medaljer og store knapper (mindst 64 punkter). Kun tryk, ingen hover.
 */
import type { Svaerhed } from '../core/indhold';
import type { DeltStatus } from '../core/faellesbaner';
import { SVAERHEDER } from '../core/fremskridt';
import { bedsteMedalje, MEDALJE, naesteBane, naesteSvaerhed, stiKurve, stiPunkter, vundetPaa } from '../core/forside';
import { billede, bygBillede, el, figurBillede, ikon, knap, lyd } from './hud';
import './start.css';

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

/** Listerne: spillets baner (eventyret), barnets egne baner og de fælles baner. */
export type Liste = 'eventyr' | 'mine' | 'alle';
/** Hvor startskærmen står: forsiden, en liste eller en bane (og listen, den kom fra). */
export type StartSide = { side: 'forside' } | { side: Liste } | { side: 'bane'; bane: string; fra: Liste };

/**
 * En telefon (på langs eller på højkant): en iPad er mindst 744 x 1024 punkter. Editoren er for trang på en telefon,
 * så her er der ingen mine baner og ingen ret-knap. Man kan spille alle andre baner.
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
  /** Er der et gemt spil (FORTSÆT)? */
  gemt: boolean;
  /** Børnenes egne baner fra editoren, nyeste først. */
  egne: StartBane[];
  /** De fælles baner i portalen. */
  delte: StartBane[];
  /** Hvor startskærmen skal stå. */
  side: StartSide;
}

export interface StartHandlinger {
  spil(navn: string, svaerhed: Svaerhed): void;
  fortsaet(): void;
  /** Åbn samlealbummet. */
  album(): void;
  /** Åbn baneeditoren: med en egen bane (navn), eller med kladden. */
  editor(navn?: string): void;
  /** Smid en egen bane ud. */
  slet(navn: string): void;
  /** Del en egen bane med alle (gennem portalen). Startskærmen vises igen, når det er gjort. */
  del(navn: string): void;
  /** Startskærmen har skiftet side. */
  side(s: StartSide): void;
  /** Sæt den fælles tilbage-pil: en handling, eller null (ud til bykortet). */
  tilbage(gaa: (() => void) | null): void;
}

/** Fjenderne, der viser sværheden. */
const MODSTANDERE: Record<Svaerhed, string[]> = {
  let: ['fjenderidder'],
  normal: ['fjenderidder', 'fjenderidder'],
  svaer: ['fjenderidder', 'kaempetrold', 'fjenderidder'],
};

/** Et forhåndsbillede som element. Et lærred kan kun stå ét sted, så det kopieres. */
function forhaandsbillede(f: StartBane['forhaand']): HTMLElement | null {
  if (typeof f === 'string') return billede(f);
  if (!f) return null;
  const c = document.createElement('canvas');
  c.width = f.width;
  c.height = f.height;
  c.getContext('2d')?.drawImage(f, 0, 0);
  return c;
}

function ryst(k: HTMLElement): void {
  k.classList.remove('ryst');
  void k.offsetWidth;
  k.classList.add('ryst');
}

/** Vis startskærmen. Giver roden, som fjernes, når en bane startes. */
export function visStart(forælder: HTMLElement, d: StartData, h: StartHandlinger): HTMLElement {
  const telefon = erTelefon();
  const rod = el('div', 'start');
  let stiObs: ResizeObserver | null = null;

  const baner = (l: Liste) => (l === 'eventyr' ? d.baner : l === 'mine' ? d.egne : d.delte);
  const find = (l: Liste, navn: string) => baner(l).find((b) => b.navn === navn) ?? null;

  function gaaTil(s: StartSide): void {
    // Telefonen har ingen mine baner, og en bane, der er væk (smidt ud), viser listen i stedet.
    if (telefon && (s.side === 'mine' || (s.side === 'bane' && s.fra === 'mine'))) s = { side: 'forside' };
    if (s.side === 'bane' && !find(s.fra, s.bane)) s = { side: s.fra };
    stiObs?.disconnect();
    stiObs = null;
    h.side(s);
    rod.dataset.side = s.side;
    if (s.side === 'forside') {
      h.tilbage(null);
      rod.replaceChildren(forside());
    } else if (s.side === 'bane') {
      const fra = s.fra;
      h.tilbage(() => {
        lyd.tryk();
        gaaTil({ side: fra });
      });
      rod.replaceChildren(baneSide(fra, find(fra, s.bane)!));
    } else {
      h.tilbage(() => {
        lyd.tryk();
        gaaTil({ side: 'forside' });
      });
      rod.replaceChildren(s.side === 'eventyr' ? sti() : gitter(s.side));
    }
  }

  // ---------- 1. Forsiden ----------
  function forside(): HTMLElement {
    const doer = (navn: string, klasse: string, indhold: (Node | null)[], tryk: () => void) =>
      knap(`start-doer ${klasse}`, navn, [el('span', 'start-doer-billede', ...indhold)], () => {
        lyd.tryk();
        tryk();
      });
    const eventyr = doer('eventyr', 'doer-eventyr', [billede(figurBillede('ridder')), billede(bygBillede('borg')), billede(figurBillede('fjenderidder'))], () => {
      lyd.sig('eventyr');
      gaaTil({ side: 'eventyr' });
    });
    const fortsaet = knap('start-fortsaet', 'fortsaet-gemt', [billede(ikon('play'))], () => {
      lyd.tryk();
      lyd.sig('fortsaet');
      h.fortsaet();
    });
    fortsaet.hidden = !d.gemt;
    const kort: HTMLElement[] = [el('div', 'start-doer-plads plads-eventyr', eventyr, fortsaet)];
    if (d.sandkasse) {
      const navn = d.sandkasse;
      // En glad by med dyr: ingen riddere, så den ikke ligner eventyret.
      kort.push(
        doer(
          'byg-frit',
          'doer-byg',
          [
            billede(bygBillede('moelle'), 'by-moelle'),
            billede(bygBillede('borg'), 'by-borg'),
            billede(bygBillede('hus'), 'by-hus'),
            billede(figurBillede('kat'), 'by-kat'),
            billede(figurBillede('enhjoerning'), 'by-enhjoerning'),
            billede(figurBillede('pindsvin'), 'by-pindsvin'),
          ],
          () => {
            lyd.sig('sandkasse');
            h.spil(navn, 'normal');
          },
        ),
      );
    }
    if (!telefon) {
      // Mine baner: et banekort med penslen (barnets egen bane, eller spillets første som eksempel).
      const eks = d.egne[0]?.forhaand ?? d.baner[0]?.forhaand ?? null;
      kort.push(
        doer('mine', 'doer-mine', [forhaandsbillede(eks), billede(ikon('pensel'), 'mine-pensel')], () => {
          lyd.sig('mine-baner');
          gaaTil({ side: 'mine' });
        }),
      );
    }
    kort.push(
      doer('alle', 'doer-alle', [billede(ikon('alle'))], () => {
        lyd.sig('alles-baner');
        gaaTil({ side: 'alle' });
      }),
      doer('album', 'doer-album', [billede(ikon('album'))], () => {
        lyd.sig('album');
        h.album();
      }),
    );
    return el('div', `start-forside${d.sandkasse ? '' : ' uden-byg'}${telefon ? ' uden-mine' : ''}`, ...kort);
  }

  // ---------- 2a. Eventyret: stien ----------
  function sti(): HTMLElement {
    const naeste = naesteBane(d.baner);
    const vej = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    vej.classList.add('sti-vej');
    const flade = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    flade.classList.add('sti-flade');
    const streg = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    streg.classList.add('sti-streg');
    vej.append(flade, streg);
    const stop = d.baner.map((b) => {
      const k = knap(`sti-stop land-${b.landskab}${b.aaben ? '' : ' laast'}${b.navn === naeste ? ' naeste' : ''}`, `bane-${b.navn}`, [el('span', 'sti-billede', forhaandsbillede(b.forhaand))], () => {
        if (!b.aaben) {
          lyd.forkert();
          ryst(k);
          return;
        }
        lyd.tryk();
        lyd.sig(b.banetype);
        gaaTil({ side: 'bane', bane: b.navn, fra: 'eventyr' });
      });
      k.dataset.stjerner = String(b.stjerner);
      const m = bedsteMedalje(b.stjerner);
      if (m) k.append(billede(ikon(`medalje-${m}`), 'sti-medalje'));
      if (!b.aaben) k.append(el('span', 'sti-laas', billede(ikon('laas'))));
      if (b.navn === naeste) k.append(billede(figurBillede('ridder'), 'sti-ridder'));
      return k;
    });
    const flade2 = el('div', 'sti-flade-boks', vej, ...stop);
    const rul = el('div', 'start-sti rul', flade2);
    const placer = () => {
      const w = rul.clientWidth;
      const h0 = rul.clientHeight;
      if (!w || !h0) return;
      // Stoppets størrelse: så stor som pladsen tillader (mindst 4 i bredden på iPad, 2 på en smal telefon).
      const kolonner = w >= 700 ? 4 : w >= 480 ? 3 : 2;
      const kant = Math.min(30, w * 0.04);
      const sb = Math.min(230, (w - 2 * kant) / kolonner - 26);
      const sh = Math.round(sb * 0.66);
      const raekker = Math.ceil(stop.length / kolonner);
      // Rækkerne fylder skærmens højde, når der er plads, ellers kan stien rulles.
      const raekke = Math.max(sh + 46, Math.min(sh * 1.9, (h0 - 2 * kant) / raekker));
      const { punkter, hoejde } = stiPunkter(stop.length, w, kolonner, raekke, kant);
      const H = Math.max(hoejde, h0);
      const dy = H - hoejde;
      flade2.style.height = `${H}px`;
      vej.setAttribute('viewBox', `0 0 ${w} ${H}`);
      vej.setAttribute('width', String(w));
      vej.setAttribute('height', String(H));
      const flyttet = punkter.map((p) => ({ x: p.x, y: p.y + dy }));
      const kurve = stiKurve(flyttet);
      flade.setAttribute('d', kurve);
      streg.setAttribute('d', kurve);
      flade.style.strokeWidth = `${Math.round(sb * 0.2)}px`;
      stop.forEach((k, i) => {
        k.style.left = `${Math.round(flyttet[i].x - sb / 2)}px`;
        k.style.top = `${Math.round(flyttet[i].y - sh / 2)}px`;
        k.style.width = `${Math.round(sb)}px`;
        k.style.height = `${sh}px`;
      });
      // Den næste bane (eller den sidste åbne) skal kunne ses, når stien er højere end skærmen.
      const i = Math.max(0, d.baner.findIndex((b) => b.navn === naeste));
      rul.scrollTop = Math.max(0, flyttet[naeste ? i : 0].y - h0 / 2);
    };
    if (typeof ResizeObserver === 'function') {
      stiObs = new ResizeObserver(() => placer());
      stiObs.observe(rul);
    }
    requestAnimationFrame(placer);
    return rul;
  }

  // ---------- 2b. Mine og alles baner: et gitter ----------
  function gitter(l: 'mine' | 'alle'): HTMLElement {
    const liste = baner(l);
    const kort: HTMLElement[] = liste.map((b) => {
      const born: (Node | null)[] = [el('span', 'start-billede', forhaandsbillede(b.forhaand))];
      if (b.titel?.length) born.push(el('span', 'start-titel', ...b.titel.map((t) => billede(t))));
      if (b.skaber) {
        const s = el('span', 'start-skaber');
        s.textContent = b.skaber;
        born.push(s);
      }
      if (b.status) born.push(el('span', `start-status status-${b.status}`, billede(ikon(STATUS_IKON[b.status]))));
      const m = bedsteMedalje(b.stjerner);
      born.push(m ? billede(ikon(`medalje-${m}`), 'start-medalje') : null);
      const k = knap(`start-kort land-${b.landskab}`, `bane-${b.navn}`, born, () => {
        lyd.tryk();
        if (b.banetype) lyd.sig(b.banetype);
        gaaTil({ side: 'bane', bane: b.navn, fra: l });
      });
      k.dataset.stjerner = String(b.stjerner);
      return k;
    });
    if (l === 'mine') {
      // Først et kort med penslen: tegn en ny bane.
      kort.unshift(
        knap('start-kort start-ny', 'ny-bane', [el('span', 'start-billede', billede(ikon('pensel')))], () => {
          lyd.tryk();
          h.editor();
        }),
      );
    }
    if (l === 'alle' && liste.length === 0) {
      // Ingen fælles baner endnu (eller ingen forbindelse til portalen): et tomt kort med hjelmene.
      kort.push(knap('start-kort start-ny start-tom', 'ingen-delte', [el('span', 'start-billede', billede(ikon('alle')))], () => lyd.forkert()));
    }
    return el('div', 'start-gitter rul', ...kort);
  }

  // ---------- 3. Banen: hvem vil du kæmpe mod? ----------
  function baneSide(fra: Liste, b: StartBane): HTMLElement {
    const billedKort = el('div', `start-banebillede land-${b.landskab}`, forhaandsbillede(b.forhaand));
    if (b.titel?.length) billedKort.append(el('span', 'start-titel', ...b.titel.map((t) => billede(t))));
    if (b.skaber) {
      const s = el('span', 'start-skaber');
      s.textContent = b.skaber;
      billedKort.append(s);
    }
    if (b.status) billedKort.append(el('span', `start-status status-${b.status}`, billede(ikon(STATUS_IKON[b.status]))));

    // Rette, smide ud og dele: runde knapper på billedet (kun egne baner; rette også en fælles bane, ikke på telefon).
    if (!telefon && (fra === 'mine' || fra === 'alle')) {
      billedKort.append(
        knap('start-handling', 'ret-bane', [billede(ikon('pensel'))], () => {
          lyd.tryk();
          h.editor(b.navn);
        }),
      );
    }
    if (fra === 'mine') {
      const slet = knap('start-handling start-slet', 'slet-bane', [billede(ikon('skrald'))], () => {
        if (!slet.classList.contains('klar')) {
          // Første tryk: skraldespanden bliver rød og ryster. Et tryk mere smider banen ud.
          slet.classList.add('klar');
          lyd.forkert();
          ryst(slet);
          return;
        }
        lyd.plop();
        h.slet(b.navn);
        d.egne = d.egne.filter((x) => x.navn !== b.navn);
        gaaTil({ side: 'mine' });
      });
      billedKort.append(slet);
      if (b.kanDele) {
        const del = knap('start-handling start-del', 'del-bane', [billede(ikon('del'))], () => {
          if (del.classList.contains('sender')) return;
          lyd.tryk();
          del.classList.add('sender');
          h.del(b.navn);
        });
        billedKort.append(del);
      }
    }

    // Målet: vælt den røde borg, eller hold stand ved fjendeporten. Ukendt for en fælles bane, før den er hentet.
    const maal =
      b.banetype === 'vaelt-borgen'
        ? [billede(bygBillede('fjendeborg'), 'maal-bygning'), billede(ikon('vaelt'), 'maal-ikon')]
        : b.banetype === 'hold-stand'
          ? [billede(bygBillede('fjendeport'), 'maal-bygning'), billede(ikon('holdstand'), 'maal-ikon')]
          : null;
    const maalKort = maal
      ? knap('start-maal', 'maal', maal, () => {
          lyd.tryk();
          lyd.sig(b.banetype);
        })
      : null;

    const naeste = naesteSvaerhed(b.stjerner);
    const modstandere = SVAERHEDER.map((s) => {
      const vundet = vundetPaa(b.stjerner, s);
      const k = knap(
        `start-modstander svaer-${s}${s === naeste ? ' on' : ''}`,
        `spil-${s}`,
        [
          el('span', 'modstander-hold', ...MODSTANDERE[s].map((f) => billede(figurBillede(f), f === 'kaempetrold' ? 'stor' : ''))),
          billede(ikon(vundet ? `medalje-${MEDALJE[s]}` : 'medalje-tom'), `modstander-medalje${vundet ? ' vundet' : ''}`),
          el('span', 'modstander-play', billede(ikon('play'))),
        ],
        () => {
          lyd.tryk();
          lyd.sig(s);
          h.spil(b.navn, s);
        },
      );
      return k;
    });
    return el('div', `start-bane${maalKort ? '' : ' uden-maal'}`, el('div', 'start-bane-top', billedKort, maalKort), el('div', 'start-modstandere', ...modstandere));
  }

  gaaTil(d.side);
  forælder.append(rod);
  return rod;
}
