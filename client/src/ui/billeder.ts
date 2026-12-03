/**
 * Billederne i menuen: de samme vektortegninger som på kortet (content/<slags>/<ting>/grafik/*.svg), som Vite lægger
 * ud som filer (eller data:-adresser, når de er små). Begge dele er tilladt af værtens CSP.
 * Har en ting endnu ingen tegning, bruges reserven fra /midlertidig/ (et hus, en kaserne og en ridder).
 * Ikonerne er designets egne og ligger i /ikoner/.
 */
// Kun det, menuen viser: figurerne, der står, og bygningerne (deres udgaver kommer med, men hentes aldrig).
const adresser = import.meta.glob<string>(['../content/figurer/*/grafik/staa.svg', '../content/bygninger/*/grafik/*.svg'], {
  query: '?url',
  import: 'default',
  eager: true,
});

/** Mappen, spillet ligger i: "./" i det byggede spil, så adresserne virker både i roden og under en sti. */
export const ROD = import.meta.env.BASE_URL;

const RESERVE = `${ROD}midlertidig/`;

/** Adressen på en tegning, fx tegning('figurer', 'ridder', 'staa') eller tegning('bygninger', 'hus', 'hus'). */
export function tegning(slags: string, ting: string, fil: string): string | undefined {
  return adresser[`../content/${slags}/${ting}/grafik/${fil}.svg`];
}

export const ikon = (navn: string): string => `${ROD}ikoner/ico-${navn}.svg`;

export const figurBillede = (navn: string): string => tegning('figurer', navn, 'staa') ?? `${RESERVE}fig-ridder.svg`;

export const bygBillede = (navn: string): string => tegning('bygninger', navn, navn) ?? `${RESERVE}byg-hus.svg`;
