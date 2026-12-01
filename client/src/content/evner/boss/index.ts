import type { Evne } from '../../../core/indhold';

/**
 * En boss, fx { figur: 'kaempetrold' }: banetypen sender den med den sidste bølge.
 * Bossen er ikke med i `laver`, så den kommer ikke med de almindelige bølger.
 */
const boss: Evne = {
  navn: 'boss',
  kun: 'bygning',
  tjek: (t) => {
    if (typeof t.figur !== 'string' || t.figur === '') return 'figur skal være et navn';
    return Object.keys(t).length === 1 ? null : 'ukendt felt';
  },
  boss: (t) => t.figur as string,
};
export default boss;
