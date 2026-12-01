/**
 * Spillets lydeffekter som opskrifter: toner og støj, som browseren laver selv (Web Audio), som i version 1.
 * Ingen lydfiler, så intet at hente og ingen licenser. Filen er ren data, så den kan testes uden browser.
 *
 * En figur eller bygning kan vælge sin egen lyd med `lyd: '<navn>'` i sine data (fx T-rex brøler).
 * Uden `lyd` lyder en ny figur som `klar` og en ny bygning som `bygget`.
 */

export interface Tone {
  /** Frekvens i Hz ved start, og `til` ved slut (glider). */
  f: number;
  til?: number;
  /** Sekunder. */
  varighed: number;
  form: 'sine' | 'triangle' | 'square' | 'sawtooth';
  styrke: number;
  /** Sekunder efter lydens start. */
  efter?: number;
}

export interface Stoej {
  stoej: true;
  varighed: number;
  styrke: number;
  /** Lavpasfilter i Hz: lav er dump (puf), høj er hvæsende (plask). */
  filter: number;
  efter?: number;
}

export interface Lyd {
  dele: (Tone | Stoej)[];
  /** Mindst så mange millisekunder mellem to af samme lyd, så en stor kamp ikke larmer. */
  pause?: number;
}

const tone = (f: number, varighed: number, form: Tone['form'], styrke: number, til = f, efter = 0): Tone => ({ f, til, varighed, form, styrke, efter });
const stoej = (varighed: number, styrke: number, filter: number, efter = 0): Stoej => ({ stoej: true, varighed, styrke, filter, efter });

export const LYDE = {
  // knapper
  tryk: { dele: [tone(660, 0.07, 'triangle', 0.15, 880)], pause: 30 },
  forkert: { dele: [tone(220, 0.16, 'triangle', 0.18, 200), tone(185, 0.26, 'triangle', 0.18, 170, 0.13)], pause: 80 },
  plop: { dele: [tone(520, 0.2, 'sine', 0.25, 140)], pause: 60 },

  // arbejde og ressourcer
  hug: { dele: [stoej(0.07, 0.12, 1800), tone(180, 0.06, 'square', 0.04, 120)], pause: 140 },
  hak: { dele: [tone(1400, 0.05, 'triangle', 0.06, 900), stoej(0.04, 0.06, 4000)], pause: 140 },
  moent: { dele: [tone(988, 0.06, 'square', 0.03), tone(1319, 0.12, 'square', 0.03, 1319, 0.06)], pause: 120 },
  bygget: { dele: [tone(523, 0.1, 'triangle', 0.14), tone(659, 0.1, 'triangle', 0.14, 659, 0.1), tone(784, 0.22, 'triangle', 0.14, 784, 0.2)], pause: 150 },
  saet: { dele: [tone(220, 0.12, 'triangle', 0.15, 140)], pause: 60 },

  // figurer, når de er lavet
  klar: { dele: [tone(440, 0.08, 'square', 0.06), tone(660, 0.14, 'square', 0.06, 660, 0.09)], pause: 120 },
  broel: { dele: [tone(160, 0.5, 'sawtooth', 0.12, 70), stoej(0.4, 0.08, 900)], pause: 300 },
  trompet: { dele: [tone(330, 0.18, 'square', 0.07, 520), tone(520, 0.35, 'square', 0.07, 440, 0.16)], pause: 300 },
  skrig: { dele: [tone(1500, 0.22, 'sawtooth', 0.06, 2300), tone(2300, 0.25, 'sawtooth', 0.05, 1200, 0.2)], pause: 300 },
  mjav: { dele: [tone(700, 0.12, 'triangle', 0.12, 1100), tone(1100, 0.28, 'triangle', 0.12, 600, 0.11)], pause: 300 },
  pip: { dele: [tone(1200, 0.06, 'sine', 0.12, 1600), tone(1500, 0.08, 'sine', 0.12, 1900, 0.09)], pause: 150 },
  magi: { dele: [0, 1, 2, 3, 4].map((i) => tone(880 * 1.25 ** i, 0.18, 'sine', 0.07, 880 * 1.25 ** i, i * 0.06)), pause: 200 },
  motor: { dele: [tone(180, 0.5, 'sawtooth', 0.05, 320), tone(184, 0.5, 'square', 0.03, 326)], pause: 300 },
  grynt: { dele: [tone(120, 0.22, 'sawtooth', 0.1, 90), stoej(0.15, 0.05, 600)], pause: 200 },

  // kamp
  slag: { dele: [stoej(0.05, 0.08, 3000), tone(300, 0.05, 'sawtooth', 0.03, 150)], pause: 110 },
  skud: { dele: [tone(900, 0.09, 'sine', 0.05, 300)], pause: 110 },
  puf: { dele: [stoej(0.18, 0.12, 700)], pause: 90 },
  bom: { dele: [stoej(0.3, 0.2, 500), tone(110, 0.25, 'sine', 0.2, 50)], pause: 120 },
  heler: { dele: [tone(784, 0.12, 'sine', 0.06), tone(1175, 0.2, 'sine', 0.06, 1175, 0.08)], pause: 400 },
  horn: { dele: [tone(196, 0.5, 'sawtooth', 0.08, 185), tone(147, 0.6, 'sawtooth', 0.06, 140, 0.1)], pause: 800 },
  klokke: { dele: [1, 2, 2.76].map((m, i) => tone(660 * m, 0.9 - i * 0.2, 'sine', 0.1 / (i + 1))), pause: 900 },
  boing: { dele: [tone(200, 0.25, 'sine', 0.18, 700)], pause: 120 },
  port: { dele: [tone(140, 0.25, 'sawtooth', 0.07, 220), stoej(0.12, 0.08, 800, 0.2)], pause: 200 },
  plask: { dele: [stoej(0.28, 0.12, 3200), tone(900, 0.18, 'sine', 0.05, 300)], pause: 150 },

  // banens slutning og albummet
  vundet: { dele: [523, 659, 784, 1047, 784, 1047].map((f, i) => tone(f, 0.22, 'triangle', 0.16, f, i * 0.14)) },
  tabt: { dele: [392, 330, 262, 196].map((f, i) => tone(f, 0.3, 'triangle', 0.14, f * 0.97, i * 0.22)) },
  ny: { dele: [784, 988, 1175, 1568].map((f, i) => tone(f, 0.16, 'sine', 0.1, f, i * 0.08)), pause: 300 },
} satisfies Record<string, Lyd>;

export type LydNavn = keyof typeof LYDE;

export const erLyd = (navn: unknown): navn is LydNavn => typeof navn === 'string' && Object.hasOwn(LYDE, navn);

/** Hvor længe lyden varer, i sekunder (til tests). */
export const varighed = (l: Lyd): number => Math.max(...l.dele.map((d) => (d.efter ?? 0) + d.varighed));
