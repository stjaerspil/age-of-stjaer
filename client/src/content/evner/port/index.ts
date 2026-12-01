import { tjekTal, type Evne } from '../../../core/indhold';

/** Port: et stykke mur kan laves om til en port, og en voldgrav til en vindebro, som kun egne figurer kan gå igennem. */
const port: Evne = {
  navn: 'port',
  kun: 'bygning',
  tjek: (t) => tjekTal(t, {}),
  port: true,
};
export default port;
