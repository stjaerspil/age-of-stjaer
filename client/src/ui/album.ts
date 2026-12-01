/**
 * Samlealbummet på skærmen: en side med en plads til hver figur, barnet kan lave.
 * - En figur, barnet har lavet, vises i farver. Et tryk på den spiller dens lyd og siger dens navn.
 * - En figur, barnet ikke har lavet endnu, er en mørk skygge.
 * - Øverst: hvor mange der er fundet, som tal (fx 7 / 20). Tilbage-knappen lukker albummet.
 *
 * Ingen tekst, kun billeder og tal. Knapperne er mindst 64 punkter. Kun tryk.
 */
import { erLyd } from './lyde';
import { billede, el, figurBillede, ikon, knap, lyd } from './hud';

export interface AlbumData {
  /** Albummets figurer i rækkefølge. */
  figurer: string[];
  /** De figurer, barnet har lavet. */
  fundet: Set<string>;
  /** Figurens egen lyd (fra dens data), hvis den har en. */
  lydFor(navn: string): string | undefined;
}

export function visAlbum(forælder: HTMLElement, d: AlbumData, luk: () => void): HTMLElement {
  const antal = d.figurer.filter((n) => d.fundet.has(n)).length;
  const pladser = d.figurer.map((navn) => {
    const fundet = d.fundet.has(navn);
    const k = knap(`album-plads${fundet ? ' fundet' : ''}`, `album-${navn}`, [billede(figurBillede(navn))], () => {
      if (!fundet) {
        lyd.forkert();
        return;
      }
      const l = d.lydFor(navn);
      lyd.spil(erLyd(l) ? l : 'klar');
      lyd.sig(navn);
      k.classList.remove('hop');
      void k.offsetWidth;
      k.classList.add('hop');
    });
    return k;
  });
  const tilbage = knap('album-tilbage', 'album-tilbage', [billede(ikon('tilbage'))], () => {
    lyd.tryk();
    rod.remove();
    luk();
  });
  const rod = el(
    'div',
    'album',
    el('div', 'album-top', tilbage, el('span', 'album-antal', billede(ikon('album')), `${antal} / ${d.figurer.length}`)),
    el('div', 'album-gitter rul', ...pladser),
  );
  rod.dataset.fundet = String(antal);
  forælder.append(rod);
  return rod;
}

/** En lille hilsen i spillet, når en figur er ny i albummet: figuren og albummet dukker op et øjeblik. */
export function visNyIAlbum(forælder: HTMLElement, navn: string): void {
  const n = el('div', 'album-ny', billede(ikon('album')), billede(figurBillede(navn)));
  n.dataset.figur = navn;
  forælder.append(n);
  lyd.spil('ny');
  window.setTimeout(() => n.remove(), 2600);
}
