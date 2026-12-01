/**
 * Baneeditorens tegninger oven på kortet (KortScene): bygningerne (borg og fjender), skyggen af en bygning, der
 * flyttes (grøn grund, hvor den kan stå, rød, hvor den ikke kan), fjendens vej hen til borgen som prikker
 * (som i designets tavle "Baneeditor"), og en rød ring, der blinker, hvor banen har en fejl.
 *
 * Phasers verden er SKALA gange designets pixel (se tegninger.ts).
 */
import Phaser from 'phaser';
import { SPILLER, type Katalog } from '../core/indhold';
import type { BaneTing } from '../core/bane';
import type { Tern } from '../core/sti';
import { tileToScreen } from './iso';
import { RAMMER, SKALA } from './tegninger';
import { bygningsFil } from './billedark';
import { bygningsDybde } from './dybde';
import { saetBygningsbillede } from './SpilLag';

const DYBDE = { vej: 4, grund: 5, fejl: 100000 };

export interface Skygge {
  navn: string;
  kol: number;
  raek: number;
  ok: boolean;
}

export class EditorLag {
  private billeder: Phaser.GameObjects.Image[] = [];
  private readonly skyggeBillede: Phaser.GameObjects.Image;
  private readonly grund: Phaser.GameObjects.Graphics;
  private readonly vejen: Phaser.GameObjects.Graphics;
  private readonly fejlRing: Phaser.GameObjects.Graphics;
  private fejlSted: { kol: number; raek: number } | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly katalog: Katalog,
  ) {
    this.vejen = scene.add.graphics().setDepth(DYBDE.vej).setScale(SKALA);
    this.grund = scene.add.graphics().setDepth(DYBDE.grund).setScale(SKALA);
    this.fejlRing = scene.add.graphics().setDepth(DYBDE.fejl).setScale(SKALA);
    this.skyggeBillede = scene.add.image(0, 0, '__DEFAULT').setVisible(false);
    scene.events.on(Phaser.Scenes.Events.UPDATE, this.blink, this);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.UPDATE, this.blink, this));
  }

  private stoerrelse(navn: string): number {
    return this.katalog.bygninger.get(navn)?.stoerrelse ?? 1;
  }

  /** Sæt et billede af bygningen med dens øverste hjørne på grunden. `skjult` er en bygning, der flyttes lige nu. */
  tegnTing(ting: readonly BaneTing[], skjult = -1): void {
    ting.forEach((t, i) => {
      let b = this.billeder[i];
      if (!b) {
        b = this.scene.add.image(0, 0, '__DEFAULT');
        this.billeder.push(b);
      }
      this.saet(b, t.navn, t.hold, t.kol, t.raek);
      b.setVisible(i !== skjult).setAlpha(1).clearTint();
    });
    for (let i = ting.length; i < this.billeder.length; i++) this.billeder[i].setVisible(false);
  }

  private saet(b: Phaser.GameObjects.Image, navn: string, hold: number, kol: number, raek: number): void {
    const s = this.stoerrelse(navn);
    const fil = bygningsFil(navn, hold !== SPILLER, false, () => false, (f) => RAMMER.has(`bygninger/${navn}/${f}`));
    saetBygningsbillede(b, navn, fil, s);
    const top = tileToScreen(kol - 0.5, raek - 0.5);
    b.setPosition(top.x * SKALA, top.y * SKALA).setDepth(bygningsDybde({ kol, raek, s }));
  }

  /** Skyggen af en bygning, der flyttes eller sættes. Null skjuler den. */
  skygge(s: Skygge | null): void {
    const g = this.grund;
    g.clear();
    if (!s) return void this.skyggeBillede.setVisible(false);
    const n = this.stoerrelse(s.navn);
    g.fillStyle(s.ok ? 0x57d163 : 0xff5a4a, 0.5);
    g.lineStyle(3, s.ok ? 0x2e9e4f : 0xd64032, 1);
    const pts = [
      tileToScreen(s.kol - 0.5, s.raek - 0.5),
      tileToScreen(s.kol + n - 0.5, s.raek - 0.5),
      tileToScreen(s.kol + n - 0.5, s.raek + n - 0.5),
      tileToScreen(s.kol - 0.5, s.raek + n - 0.5),
    ];
    g.beginPath();
    g.moveTo(pts[0].x, pts[0].y);
    for (const p of pts.slice(1)) g.lineTo(p.x, p.y);
    g.closePath();
    g.fillPath();
    g.strokePath();
    const b = this.skyggeBillede;
    this.saet(b, s.navn, s.navn === 'borg' ? SPILLER : 1, s.kol, s.raek);
    b.setDepth(b.depth + 0.5).setVisible(true).setAlpha(0.7).setTint(s.ok ? 0xffffff : 0xff8080);
  }

  /** Fjendens vej som hvide prikker med mørk kant. Null skjuler den. */
  vej(tern: readonly Tern[] | null): void {
    const g = this.vejen;
    g.clear();
    if (!tern) return;
    g.fillStyle(0xffffff, 0.95);
    g.lineStyle(2, 0x2b2420, 0.8);
    tern.forEach(([k, r], i) => {
      if (i % 2) return;
      const p = tileToScreen(k, r);
      g.fillCircle(p.x, p.y, 4.5);
      g.strokeCircle(p.x, p.y, 4.5);
    });
  }

  /** Den røde ring, hvor banen har en fejl. Null skjuler den. */
  fejl(sted: { kol: number; raek: number } | null): void {
    this.fejlSted = sted;
    if (!sted) this.fejlRing.clear();
  }

  private blink(tid: number): void {
    const s = this.fejlSted;
    if (!s) return;
    const g = this.fejlRing;
    g.clear();
    const p = tileToScreen(s.kol + 0.5, s.raek + 0.5);
    const puls = 0.5 + 0.5 * Math.sin(tid / 180);
    g.lineStyle(6, 0xff3b30, 0.5 + 0.5 * puls);
    g.strokeEllipse(p.x, p.y, 120 + 30 * puls, 60 + 15 * puls);
  }
}
