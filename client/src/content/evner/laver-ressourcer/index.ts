import { tal, tjekTal, type Evne } from '../../../core/indhold';

/** Giver træ og guld helt af sig selv, fx en mølle: { trae: 3, guld: 3, hver: 4 }. */
const laverRessourcer: Evne = {
  navn: 'laver-ressourcer',
  kun: 'bygning',
  tjek: (t) => tjekTal(t, { trae: [0, 100], guld: [0, 100], hver: [1, 120] }),
  trin(v, ting, t, dt) {
    if (ting.slags !== 'bygning' || !ting.faerdig) return;
    ting.ur.ressourcer = (ting.ur.ressourcer ?? tal(t, 'hver')) - dt;
    if (ting.ur.ressourcer > 0) return;
    ting.ur.ressourcer += tal(t, 'hver');
    v.giv(ting.hold, { trae: tal(t, 'trae'), guld: tal(t, 'guld') });
  },
};
export default laverRessourcer;
