import Phaser from 'phaser';
import './style.css';
import { startTopBar } from './portal';
import { KortScene, type KortStatus } from './render/KortScene';
import { katalog } from './content';
import { INDBYGGEDE_BANER } from './content/baner';
import { laesTiled } from './core/bane';
import { aabnBane } from './core/validering';
import { hentGrafik } from './render/SpilLag';
import { alleVektorer, hentBilleder } from './render/billedark';
import { RAMMER, SKALA } from './render/tegninger';
import { tileToScreen } from './render/iso';
import { fodpunkt } from './ui/styring';
import { Spil } from './ui/spil';
import { lyd, visBanevalg } from './ui/hud';

// Safari må ikke zoome hele siden (knib eller dobbelttryk) eller vise sin egen menu. Kortet zoomer selv.
for (const type of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick', 'contextmenu']) {
  document.addEventListener(type, (e) => e.preventDefault(), { passive: false });
}
// Træk for at genindlæse og at skubbe hele siden: ingen berøring må rulle siden.
// Kun en strimmel med knapper må rulle sidelæns, hvis der er flere knapper, end der er plads til.
document.addEventListener(
  'touchmove',
  (e) => {
    if (!(e.target instanceof Element && e.target.closest('.strimmel-knapper'))) e.preventDefault();
  },
  { passive: false },
);

void startTopBar(document.getElementById('top')!).then((mig) => {
  document.body.dataset.player = mig.player?.id ?? '';
});

/** Lærredet tegnes i skærmens rigtige opløsning (retina), men højst 2x, så en iPad ikke skal tegne for mange pixel. */
const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
const parent = document.getElementById('game')!;
const stoerrelse = () => ({
  w: Math.max(1, Math.round(parent.clientWidth * dpr)),
  h: Math.max(1, Math.round(parent.clientHeight * dpr)),
});
const start = stoerrelse();

// Den endelige grafik (vektortegningerne i indholdets mapper) gøres klar, før kortet tegnes første gang.
const billeder = await hentBilleder(alleVektorer(), SKALA);

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent,
  width: start.w,
  height: start.h,
  backgroundColor: '#2f7a22',
  banner: false,
  disableContextMenu: true,
  audio: { noAudio: true },
  scale: { mode: Phaser.Scale.NONE, zoom: 1 / dpr },
  // Fingre og mus læses af KortScene direkte fra lærredet (pointer-hændelser med capture).
  input: { mouse: false, touch: false, keyboard: false, gamepad: false },
  render: { antialias: true, mipmapFilter: 'LINEAR_MIPMAP_LINEAR' },
  callbacks: {
    preBoot: (g) => {
      g.registry.set('dpr', dpr);
      g.registry.set('billeder', billeder);
      g.registry.set('landskaber', [...katalog.landskaber.keys()].map((l) => katalog.landskabKaede(l)));
    },
  },
  scene: [KortScene],
});

// Billedarkene ligger kun på grafikkortet. Mister browseren grafikkortet (fx når en iPad har spillet i baggrunden
// og mangler hukommelse), kan Phaser ikke lægge dem op igen: så startes spillet forfra (fremskridt er gemt).
// Hændelsen bobler ikke, men fanges på vej ned til lærredet.
parent.addEventListener('webglcontextrestored', () => location.reload(), true);

new ResizeObserver(() => {
  const s = stoerrelse();
  if (s.w !== game.scale.width || s.h !== game.scale.height) game.scale.resize(s.w, s.h);
}).observe(parent);

game.events.on('aos-tern', (kol: number, raek: number, terraen: string) => {
  document.body.dataset.tern = `${kol},${raek},${terraen}`;
});

/** Hvor lang tid spillet bruger pr. billede (opdatering og tegning), i millisekunder, som et glidende gennemsnit. */
let trinStart = 0;
let trinTid = -1;
game.events.on(Phaser.Core.Events.PRE_STEP, () => (trinStart = performance.now()));
game.events.on(Phaser.Core.Events.POST_RENDER, () => {
  const t = performance.now() - trinStart;
  trinTid = trinTid < 0 ? t : trinTid * 0.95 + t * 0.05;
});

const scene = () => game.scene.getScene('kort') as KortScene;
const stage = document.querySelector<HTMLElement>('.stage')!;

// ---------- Banevalg og spillet ----------

/** ?kort=proeve viser kun prøvekortet fra fase 2 (kameraets browsertests). ?bane=<navn> starter en bane med det samme. */
const params = new URLSearchParams(location.search);
const kunKort = params.get('kort') === 'proeve';
let spil: Spil | null = null;
let banevalg: HTMLElement | null = null;

// Banerne i den rækkefølge, de spilles ("nr" i banen), og sandkassen sidst.
const baner = Object.entries(INDBYGGEDE_BANER)
  .flatMap(([navn, json]) => {
    const l = laesTiled(json);
    return l.bane ? [{ navn, banetype: l.bane.banetype, landskab: l.bane.landskab, nr: l.bane.tal.nr || 1000 }] : [];
  })
  .sort((a, b) => a.nr - b.nr || a.navn.localeCompare(b.navn));

function visBaner(): void {
  const varISpil = !!spil;
  spil?.luk();
  spil = null;
  delete document.body.dataset.spil;
  // Bag banevalget vises prøvekortet igen, uden den gamle banes rester.
  if (varISpil) {
    game.registry.remove('kort');
    game.registry.remove('landskab');
    game.registry.remove('landskabFarver');
    scene().scene.restart();
  }
  banevalg?.remove();
  banevalg = visBanevalg(stage, baner, startBane);
}

function startBane(navn: string): void {
  const aaben = aabnBane(INDBYGGEDE_BANER[navn], katalog);
  if (!aaben.verden) {
    // En ødelagt bane startes ikke (planen afsnit 5). Det sker kun, hvis en indbygget bane er gået i stykker.
    lyd.forkert();
    return;
  }
  banevalg?.remove();
  banevalg = null;
  spil?.luk();
  spil = null;
  delete document.body.dataset.spil;
  game.registry.set('kort', aaben.verden.kort);
  game.registry.set('landskab', katalog.landskabKaede(aaben.verden.bane.landskab));
  game.registry.set('landskabFarver', katalog.landskaber.get(aaben.verden.bane.landskab)?.farver);
  game.events.once('aos-ready', () => {
    const sc = scene();
    void hentGrafik(sc).then(() => {
      spil = new Spil(sc, aaben.verden, stage, { bane: navn, tilBanevalg: visBaner, igen: () => startBane(navn) });
      document.body.dataset.spil = navn;
    });
  });
  scene().scene.restart();
}

game.events.once('aos-ready', () => {
  document.body.dataset.ready = '1';
  if (kunKort) return;
  const bane = params.get('bane');
  if (bane && bane in INDBYGGEDE_BANER) startBane(bane);
  else visBaner();
});

/** Til browsertestene og fejlfinding: kameraets tilstand, billeder pr. sekund og tid pr. billede, og spillets tilstand. */
declare global {
  interface Window {
    aos?: {
      status: () => KortStatus & { fps: number; msPrBillede: number };
      zoom: (z: number) => void;
      spil: () => ReturnType<typeof spilStatus>;
      skaerm: (wx: number, wy: number) => { x: number; y: number };
      tern: (kol: number, raek: number) => { x: number; y: number };
      figur: (id: number) => { x: number; y: number } | null;
      spol: (sekunder: number) => void;
      terraen: (kol: number, raek: number) => string | null;
      kig: (kol: number, raek: number) => void;
      giv: (trae: number, guld: number) => void;
      saet: (navn: string, hold: 0 | 1 | 2, kol: number, raek: number) => number | null;
      skab: (navn: string, hold: 0 | 1 | 2, kol: number, raek: number) => number | null;
      flyt: (id: number, kol: number, raek: number) => void;
      skygge: () => ReturnType<Spil['skyggeNu']> | null;
      grafik: () => { ark: { navn: string; bredde: number; hoejde: number; laerred: number }[]; endelige: string[]; webgl: boolean };
    };
  }
}

function spilStatus() {
  if (!spil) return null;
  const v = spil.v;
  return {
    bane: spil.bane,
    tid: v.tid,
    resultat: spil.resultat ?? v.resultat,
    pause: spil.pause,
    fart: spil.fart,
    ressourcer: { ...v.ressourcer(0) },
    valgt: [...spil.styring.valgt],
    valgtBygning: spil.styring.valgtBygning,
    grupper: spil.styring.grupper.map((g) => [...g]),
    figurer: v.figurer.map((f) => ({ id: f.id, navn: f.navn, hold: f.hold, x: f.x, y: f.y, ordre: f.ordre.t, liv: f.liv, maksLiv: f.maksLiv, stille: v.staarStille(f), hoejde: f.ur.hoejde ?? 0 })),
    bygninger: v.bygninger.map((b) => ({ id: b.id, navn: b.navn, hold: b.hold, kol: b.kol, raek: b.raek, s: b.s, faerdig: b.faerdig, koe: b.koe.length, niveau: v.niveau(b), aaben: v.erAaben(b) })),
  };
}

/** Et punkt i verden (designets pixel) som et punkt på siden (CSS-pixel). */
function skaerm(wx: number, wy: number): { x: number; y: number } {
  const p = scene().kamera.tilSkaerm(wx, wy);
  const r = game.canvas.getBoundingClientRect();
  return { x: r.left + (p.x * r.width) / game.canvas.width, y: r.top + (p.y * r.height) / game.canvas.height };
}

window.aos = {
  status: () => ({ ...scene().status(), fps: game.loop.actualFps, msPrBillede: trinTid }),
  zoom: (z: number) => scene().saetZoom(z),
  spil: spilStatus,
  skaerm,
  tern: (kol, raek) => {
    const p = tileToScreen(kol, raek);
    return skaerm(p.x, p.y);
  },
  figur: (id) => {
    const f = spil?.v.ting(id);
    if (!f || f.slags !== 'figur') return null;
    const p = fodpunkt(f);
    return skaerm(p.x, p.y - 25);
  },
  spol: (s) => spil?.spol(s),
  skygge: () => spil?.skyggeNu() ?? null,
  giv: (trae, guld) => spil?.v.giv(0, { trae, guld }),
  // Til browsertestene: sæt en færdig bygning på kortet (som en bane gør).
  saet: (navn, hold, kol, raek) => spil?.v.saetBygning(navn, hold, kol, raek, true)?.id ?? null,
  // Til browsertestene: skab en figur på et tern.
  skab: (navn, hold, kol, raek) => spil?.v.skab(navn, hold, kol, raek)?.id ?? null,
  // Til browsertestene: send en figur hen til et tern.
  flyt: (id, kol, raek) => spil?.v.flyt([id], kol, raek),
  grafik: () => {
    const navne = [...new Set([...RAMMER.values()].map((r) => r.ark))].sort();
    const ark = navne.map((navn) => {
      const kilde = game.textures.get(navn).source[0];
      const c = kilde.image as HTMLCanvasElement;
      // `laerred`: de punkter, lærredet stadig holder i hukommelsen (0, når arket kun ligger på grafikkortet).
      return { navn, bredde: kilde.width, hoejde: kilde.height, laerred: c.width * c.height * 4 };
    });
    return { ark, endelige: [...RAMMER.keys()].filter((n) => n.includes('/')), webgl: game.renderer.type === Phaser.WEBGL };
  },
  terraen: (k, r) => (spil && spil.v.kort.indenfor(k, r) ? spil.v.kort.hent(k, r) : null),
  // Til browsertestene: stil kameraet over et tern (fx floden, som ikke ligger ved borgen).
  kig: (k, r) => {
    const p = tileToScreen(k + 0.5, r + 0.5);
    scene().kamera.centrer(p.x, p.y);
  },
};
