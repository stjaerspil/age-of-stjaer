/**
 * Hvilken lyd en hændelse i spillet giver. Ren logik uden browser, så den kan testes.
 *
 * Kun det, der angår barnet, larmer: egne bygninger og figurer, kampe med egne figurer, og fjendens bølger.
 * Kampe mellem fjender og dyr langt væk giver også lyd, for fjender er altid på hold mod barnet.
 */
import { SPILLER } from '../core/indhold';
import type { Haendelse, Verden } from '../core/verden';
import { erLyd, type LydNavn } from './lyde';

export function lydFor(h: Haendelse, v: Verden): LydNavn | null {
  switch (h.t) {
    case 'bygget': {
      if (h.hold !== SPILLER) return null;
      const l = v.katalog.bygninger.get(h.navn)?.lyd;
      return erLyd(l) ? l : 'bygget';
    }
    case 'lavet': {
      if (h.hold !== SPILLER) return null;
      const l = v.katalog.figurer.get(h.navn)?.lyd;
      return erLyd(l) ? l : 'klar';
    }
    case 'aflever':
      return h.hold === SPILLER ? (h.ressource === 'guld' ? 'moent' : 'hug') : null;
    case 'slag': {
      const fra = v.ting(h.fra);
      if (!fra) return 'slag';
      const a = v.egenskaber(fra).angreb;
      return a && a.raekkevidde > 1.5 ? (a.omraade ? 'bom' : 'skud') : 'slag';
    }
    case 'puf':
      return 'puf';
    case 'vaeltet':
      return 'bom';
    case 'heler':
      return 'heler';
    case 'klokke':
      return 'klokke';
    case 'boelge':
      return 'horn';
    case 'karavane':
      return 'moent';
    case 'hop':
      return v.ting(h.id)?.hold === SPILLER ? 'boing' : null;
    case 'greb':
      return 'skrig';
    case 'port':
      return 'port';
    case 'opgraderet':
      return v.ting(h.id)?.hold === SPILLER ? 'bygget' : null;
    case 'slut':
      return h.resultat === 'vundet' ? 'vundet' : h.resultat === 'tabt' ? 'tabt' : null;
    default:
      return null;
  }
}
