import Phaser from 'phaser';
import { TILE_H, TILE_W, tileToScreen } from './iso';

/**
 * Midlertidig startscene for fundamentet: en lille ø af græs og skov set skråt oppefra.
 * Kortet, kameraet og menuen kommer i de næste faser.
 */
export class StartScene extends Phaser.Scene {
  private island?: Phaser.GameObjects.Graphics;

  constructor() {
    super('start');
  }

  create(): void {
    this.island = this.add.graphics();
    this.drawIsland();
    this.scale.on('resize', () => this.drawIsland());
    this.game.events.emit('aos-ready');
  }

  private drawIsland(): void {
    const g = this.island!;
    g.clear();
    const { width, height } = this.scale;
    const size = 7;
    const cx = width / 2;
    const cy = height / 2 - (size * TILE_H) / 2;
    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        const p = tileToScreen(col, row);
        const x = cx + p.x;
        const y = cy + p.y;
        const forest = (col * 7 + row * 3) % 5 === 0;
        g.fillStyle(forest ? 0x3f8f2f : 0x7cc05a, 1);
        g.lineStyle(2.5, 0x2b2420, 1);
        g.beginPath();
        g.moveTo(x, y - TILE_H / 2);
        g.lineTo(x + TILE_W / 2, y);
        g.lineTo(x, y + TILE_H / 2);
        g.lineTo(x - TILE_W / 2, y);
        g.closePath();
        g.fillPath();
        g.strokePath();
        if (forest) {
          g.fillStyle(0x2f6b25, 1);
          g.fillTriangle(x - 10, y + 2, x + 10, y + 2, x, y - 26);
          g.strokeTriangle(x - 10, y + 2, x + 10, y + 2, x, y - 26);
        }
      }
    }
  }
}
