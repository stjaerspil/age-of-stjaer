/**
 * Hvilken lyd en hændelse i spillet giver. Ren logik uden browser, så den kan testes.
 *
 * Kun det, der angår barnet, larmer: egne bygninger, figurer, markeder, klokker og porte, og fjendens bølger.
 * Kampe og puf giver altid lyd, for fjender kæmper kun mod barnet.
 */
import { SPILLER } from '../core/indhold';
import type { Haendelse, Verden } from '../core/verden';
import { erLyd, type LydNavn } from './lyde';

export function lydFor(h: Haendelse, v: Verden): LydNavn | null {
  const egen = (id: number) => v.ting(id)?.hold === SPILLER;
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
      return egen(h.fra) ? 'heler' : null;
    case 'klokke':
      return egen(h.id) ? 'klokke' : null;
    case 'boelge':
      return 'horn';
    case 'karavane':
      return egen(h.id) ? 'moent' : null;
    case 'hop':
      return egen(h.id) ? 'boing' : null;
    case 'greb':
      return egen(h.id) ? 'skrig' : null;
    case 'port':
      return egen(h.id) ? 'port' : null;
    case 'opgraderet':
      return egen(h.id) ? 'bygget' : null;
    case 'slut':
      return h.resultat === 'vundet' ? 'vundet' : h.resultat === 'tabt' ? 'tabt' : null;
    default:
      return null;
  }
}
