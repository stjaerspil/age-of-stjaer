/**
 * Den endelige grafik: vektortegninger (SVG) i indholdets mapper, fx content/bygninger/borg/grafik/borg.svg.
 * Vite samler dem ind i spillet, når det bygges, og når spillet starter, tegnes de alle på ét billedark
 * i den opløsning, skærmen skal bruge (se tegninger.ts). Tegningerne laves af design/tegnekode/endelig.py.
 *
 * Fast regel: viewBox'ens (0, 0) er ankeret, altså det punkt, der lægges på kortet (se docs/opskrift-nyt-indhold.md).
 */

/** En vektortegning: navnet er "<slags>/<ting>/<fil>", fx "figurer/arbejder/gaa-0". Rammen er i designets pixel. */
export interface Vektor {
  navn: string;
  svg: string;
  venstre: number;
  top: number;
  bredde: number;
  hoejde: number;
}

const filer = import.meta.glob<string>('../content/*/*/grafik/*.svg', { query: '?raw', import: 'default', eager: true });

/** Læs en tegnings ramme fra dens viewBox. Kaster en fejl, hvis tegningen ikke følger reglen. */
export function laesVektor(navn: string, svg: string): Vektor {
  const m = /<svg\b[^>]*\bviewBox="([-\d.\s]+)"/.exec(svg);
  const tal = m?.[1].trim().split(/\s+/).map(Number);
  if (!tal || tal.length !== 4 || tal.some((x) => !Number.isFinite(x)) || tal[2] <= 0 || tal[3] <= 0) {
    throw new Error(`${navn}: tegningen mangler en gyldig viewBox`);
  }
  const [venstre, top, bredde, hoejde] = tal;
  return { navn, svg, venstre, top, bredde, hoejde };
}

/** Alle tegninger i indholdets mapper, sorteret efter navn. */
export function alleVektorer(): Vektor[] {
  return Object.entries(filer)
    .map(([sti, svg]) => {
      const dele = sti.split('/');
      const navn = `${dele.at(-4)}/${dele.at(-3)}/${dele.at(-1)!.replace(/\.svg$/, '')}`;
      return laesVektor(navn, svg);
    })
    .sort((a, b) => a.navn.localeCompare(b.navn));
}

/** En tegning gjort klar som billede i `skala` gange designets pixel. */
export interface Billede {
  v: Vektor;
  billede: HTMLImageElement;
}

/**
 * Vent, til et billede er indlæst. decode() hvor den findes (Safari har før afvist SVG-billeder i decode(), selv om
 * de var indlæst, så et billede, der er færdigt, tæller som indlæst), ellers load-hændelsen.
 */
async function indlaes(billede: HTMLImageElement): Promise<void> {
  const klar = () => billede.complete && billede.naturalWidth > 0;
  try {
    await billede.decode();
    return;
  } catch (e) {
    if (klar()) return;
    await new Promise<void>((ok, fejl) => {
      if (klar()) return ok();
      if (billede.complete) return fejl(e); // færdig, men uden billede: det fejlede
      billede.onload = () => ok();
      billede.onerror = () => fejl(e);
    });
  }
}

/**
 * Gør tegningerne klar som billeder. Tegningens egen bredde og højde sættes til den opløsning, der skal bruges,
 * så browseren tegner vektorerne skarpt (Safari skalerer ellers et lille billede op).
 * En tegning, der ikke kan indlæses, springes over (så bruges den midlertidige grafik), så spillet altid starter.
 */
export async function hentBilleder(vektorer: Vektor[], skala: number): Promise<Billede[]> {
  const alle = await Promise.all(
    vektorer.map(async (v): Promise<Billede | null> => {
      const svg = v.svg.replace(/<svg\b([^>]*)>/, (_hel, attr: string) => {
        const uden = attr.replace(/\s(width|height)="[^"]*"/g, '');
        return `<svg${uden} width="${Math.ceil(v.bredde * skala)}" height="${Math.ceil(v.hoejde * skala)}">`;
      });
      // Adressen frigives, når billedet er tegnet på billedarket (frigivBilleder).
      const billede = new Image();
      billede.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
      try {
        await indlaes(billede);
        return { v, billede };
      } catch (e) {
        URL.revokeObjectURL(billede.src);
        console.warn(`Tegningen ${v.navn} kunne ikke indlæses`, e);
        return null;
      }
    }),
  );
  return alle.filter((b): b is Billede => b !== null);
}

/** Frigiv tegningerne, når de er tegnet på billedarkene: adresserne og de udpakkede billeder. */
export function frigivBilleder(billeder: Billede[]): void {
  for (const { billede } of billeder) {
    URL.revokeObjectURL(billede.src);
    billede.removeAttribute('src');
  }
}

/** Det, en figur er i gang med, og som dens tegning vælges efter. */
export type Tilstand = 'staa' | 'gaa' | 'arbejd' | 'slaa';

/** Antal billeder i hver bevægelse: gang har fire trin, arbejde og slag to. */
export const BILLEDER: Record<Tilstand, number> = { staa: 1, gaa: 4, arbejd: 2, slaa: 2 };

/**
 * Hvilken af en figurs tegninger, der skal vises. Filerne i content/figurer/<navn>/grafik/ hedder
 * staa, gaa-0..3, arbejd-0..1 og slaa-0..1, og med lasten foran, når figuren bærer noget (trae-gaa-0, guld-staa).
 * Mangler en, bruges den nærmeste, der findes: slag bliver til arbejde, og alt kan blive til at stå.
 * `findes` fortæller, om en fil findes. Giver undefined, hvis figuren slet ingen endelig tegning har.
 */
export function figurFil(tilstand: Tilstand, billede: number, last: string | undefined, findes: (fil: string) => boolean): string | undefined {
  const foran = last ? `${last}-` : '';
  const nr = (t: Tilstand) => `${t}-${billede % BILLEDER[t]}`;
  const forsoeg = [
    tilstand === 'staa' ? '' : foran + nr(tilstand),
    tilstand === 'slaa' ? foran + nr('arbejd') : '',
    foran + 'staa',
    'staa',
  ];
  return forsoeg.find((f) => f && findes(f));
}

/** Nabotern, set på skærmen: nv = kol - 1, no = raek - 1, so = kol + 1, sv = raek + 1. */
export const RETNINGER = [
  ['nv', -1, 0],
  ['no', 0, -1],
  ['so', 1, 0],
  ['sv', 0, 1],
] as const;

/**
 * Hvilken af en bygnings tegninger, der skal vises. Filerne i content/bygninger/<navn>/grafik/ hedder
 * - `<navn>`: bygningen selv (og den lige mur eller voldgrav langs kol, som også bruges, når der ingen naboer er),
 * - `<navn>-fjende`: fjendens udgave, hvis den har sin egen,
 * - `<navn>-<retninger>`: for det, der trækkes med fingeren (mur, voldgrav), med naboer i de retninger, fx mur-nv-sv.
 * `nabo(dk, dr)` fortæller, om nabotern har en bygning af samme slags. Giver undefined, hvis bygningen ingen tegning har.
 */
export function bygningsFil(
  navn: string,
  fjende: boolean,
  traekkes: boolean,
  nabo: (dk: number, dr: number) => boolean,
  findes: (fil: string) => boolean,
): string | undefined {
  const forsoeg: string[] = [];
  if (traekkes) {
    const arme = RETNINGER.filter(([, dk, dr]) => nabo(dk, dr)).map(([r]) => r);
    const lige = arme.length === 0 || arme.join('-') === 'nv-so';
    if (!lige) forsoeg.push(`${navn}-${arme.join('-')}`);
  }
  if (fjende) forsoeg.push(`${navn}-fjende`);
  forsoeg.push(navn);
  return forsoeg.find(findes);
}
