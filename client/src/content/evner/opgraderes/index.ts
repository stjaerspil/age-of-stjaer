import { tal, tjekTal, type Evne } from '../../../core/indhold';

/**
 * Bygningen kan opgraderes til et højere niveau: mere liv, og skyder den, skyder den længere og hårdere
 * (tårnet, muren og kanontårnet fra version 1). Fx { niveauer: 3, trae: 60, guld: 40 }.
 * Prisen ganges med det niveau, man går fra, medmindre `fast` er 1. Med `kunUdseende` 1 bliver kun udseendet nyt
 * (kanontårnet får ildkugler og en vandballon i ny og næ, som i version 1).
 */
const opgraderes: Evne = {
  navn: 'opgraderes',
  kun: 'bygning',
  tjek: (t) => tjekTal(t, { niveauer: [2, 3], trae: [0, 500], guld: [0, 500], fast: [0, 1, 'valgfri'], kunUdseende: [0, 1, 'valgfri'] }),
  opgraderes: (t) => ({ niveauer: tal(t, 'niveauer', 3), pris: { trae: tal(t, 'trae'), guld: tal(t, 'guld') }, fast: tal(t, 'fast') === 1, kunUdseende: tal(t, 'kunUdseende') === 1 }),
};
export default opgraderes;
