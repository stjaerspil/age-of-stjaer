import type { Evne } from '../../../core/indhold';

/** Laver figurer, fx { figurer: ['ridder', 'bueskytte'] }. */
const laver: Evne = {
  navn: 'laver',
  kun: 'bygning',
  tjek: (t) => {
    const f = t.figurer;
    if (!Array.isArray(f) || f.length === 0 || !f.every((x) => typeof x === 'string')) return 'figurer skal være en liste af navne';
    return Object.keys(t).length === 1 ? null : 'ukendt felt';
  },
  laver: (t) => t.figurer as string[],
};
export default laver;
