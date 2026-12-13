import type { BygningsData } from '../../../core/indhold';

/** Markedspladsen: byt træ til guld og omvendt, og en æselkaravane kommer forbi med gaver (fra designudkastet). */
const markedsplads: BygningsData = {
  navn: 'markedsplads',
  stoerrelse: 2,
  liv: 350,
  pris: { trae: 120, guld: 40 },
  byggetid: 14,
  kanBygges: true,
  kraever: 'moelle',
  kunEn: true,
  evner: { marked: { give: 50, faa: 30, karavane: 90, gave: 20 } },
};
export default markedsplads;
