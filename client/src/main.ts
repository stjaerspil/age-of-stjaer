import Phaser from 'phaser';
import './style.css';
import { startTopBar } from './portal';
import { KortScene, type KortStatus } from './render/KortScene';

// Safari må ikke zoome hele siden (knib eller dobbelttryk) eller vise sin egen menu. Kortet zoomer selv.
for (const type of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick', 'contextmenu']) {
  document.addEventListener(type, (e) => e.preventDefault(), { passive: false });
}
// Træk for at genindlæse og at skubbe hele siden: ingen berøring må rulle siden.
document.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });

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
  callbacks: { preBoot: (g) => g.registry.set('dpr', dpr) },
  scene: [KortScene],
});

new ResizeObserver(() => {
  const s = stoerrelse();
  if (s.w !== game.scale.width || s.h !== game.scale.height) game.scale.resize(s.w, s.h);
}).observe(parent);

game.events.once('aos-ready', () => {
  document.body.dataset.ready = '1';
});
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

/** Til browsertestene og fejlfinding: kameraets tilstand, billeder pr. sekund og tid pr. billede. */
declare global {
  interface Window {
    aos?: { status: () => KortStatus & { fps: number; msPrBillede: number }; zoom: (z: number) => void };
  }
}
const scene = () => game.scene.getScene('kort') as KortScene;
window.aos = {
  status: () => ({ ...scene().status(), fps: game.loop.actualFps, msPrBillede: trinTid }),
  zoom: (z: number) => scene().saetZoom(z),
};
