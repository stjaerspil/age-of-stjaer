import Phaser from 'phaser';
import './style.css';
import { startTopBar } from './portal';
import { StartScene } from './render/StartScene';

// Safari må ikke zoome hele siden, når man kniber, og der er intet højreklik i spillet.
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('contextmenu', (e) => e.preventDefault());

void startTopBar(document.getElementById('top')!).then((mig) => {
  document.body.dataset.player = mig.player?.id ?? '';
});

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#2f7a22',
  banner: false,
  disableContextMenu: true,
  audio: { noAudio: true },
  scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
  render: { antialias: true },
  scene: [StartScene],
});

game.events.once('aos-ready', () => {
  document.body.dataset.ready = '1';
});
