import { tal, tjekTal, type Evne } from '../../../core/indhold';

/**
 * Markedspladsen: spilleren kan bytte `give` træ til `faa` guld og omvendt (Verden.handel), og hvert
 * `karavane` sekund kommer en æselkaravane forbi med `gave` træ og `gave` guld.
 */
const marked: Evne = {
  navn: 'marked',
  kun: 'bygning',
  tjek: (t) => tjekTal(t, { give: [1, 500], faa: [1, 500], karavane: [10, 600], gave: [0, 500] }),
  marked: (t) => ({ give: tal(t, 'give'), faa: tal(t, 'faa') }),
  trin(v, ting, t) {
    if (ting.slags !== 'bygning' || !ting.faerdig) return;
    // første karavane en hel periode efter, at markedet blev færdigt
    if (ting.ur.karavane === undefined) ting.ur.karavane = v.tid + tal(t, 'karavane');
    if (ting.ur.karavane > v.tid) return;
    ting.ur.karavane += tal(t, 'karavane');
    const gave = tal(t, 'gave');
    v.giv(ting.hold, { trae: gave, guld: gave });
    v.haendelse({ t: 'karavane', id: ting.id, trae: gave, guld: gave });
  },
};
export default marked;
