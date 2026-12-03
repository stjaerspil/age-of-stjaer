/**
 * Tegner spillets bygninger og figurer oven på kortet (KortScene).
 *
 * Har en ting sin endelige tegning i sin mappe (fx content/bygninger/borg/grafik/borg.svg), ligger den på
 * billedarket og bruges. Nyt indhold, der endnu ikke er tegnet, får reserven fra client/public/midlertidig
 * (et hus, en kaserne og en ridder til hvert hold).
 *
 * Phasers verden er SKALA gange designets pixel (se tegninger.ts). Dybden sættes efter ternene, så det forreste
 * står foran: terrænet har dybde 0, ringe under figurerne 5, bygninger, figurer og høj pynt 10 og op
 * (DYBDE_TING + kol + raek), liv og tegn øverst.
 */
import Phaser from 'phaser';
import { SPILLER } from '../core/indhold';
import type { Bygning, Figur, Haendelse, Verden } from '../core/verden';
import { tileToScreen } from './iso';
import { DYBDE_TING, RAMMER, SKALA, type Ramme } from './tegninger';
import { bygningsFil, figurFil, type Tilstand } from './billedark';
import { bygningsDybde, figurDybde } from './dybde';
import { fodpunkt } from '../ui/styring';

const FIGUR_SKALA = 0.9;
const MAPPE = `${import.meta.env.BASE_URL}midlertidig/`;

/** Reserven til figurer, der endnu ikke har deres endelige tegning: en ridder til hvert hold. */
const FIGURER = ['ridder', 'fjenderidder'];
/** Midlertidige bygninger: et hus til 1x1 og en kaserne til 2x2. */
const BYGNINGER: Record<string, number> = { hus: 1, kaserne: 2 };
const BYG_PAD = 18;
const BYG_TOP = 150;

/** Så mange sekunder (spillets tid) ringer klokken. */
const KLOKKE_TID = 2;
/** Så mange sekunder (spillets tid) går æselkaravanen hen til markedet. */
const KARAVANE_TID = 3;
const DYBDE = { ring: 5, ting: DYBDE_TING, liv: 100000, tegn: 100001 };

/** Hvor mange billeder i sekundet figurerne går og arbejder med. */
const GANG_FART = 8;
/** Punkter pr. tern i højden under et hop (som tegningernes højde), og hvor længe trampolinen fjedrer. */
const HOP_PX = 34;
const FJEDER_TID = 0.6;
const ARBEJDS_FART = 3;

/** Hent den midlertidige grafik. Kaldes én gang, før spillet tegnes. */
export function hentGrafik(scene: Phaser.Scene): Promise<void> {
  const mangler: string[] = [];
  for (const f of FIGURER) if (!scene.textures.exists('fig-' + f)) mangler.push('fig-' + f);
  for (const b of Object.keys(BYGNINGER)) if (!scene.textures.exists('byg-' + b)) mangler.push('byg-' + b);
  if (mangler.length === 0) return Promise.resolve();
  return new Promise((ok) => {
    for (const navn of mangler) scene.load.svg(navn, MAPPE + navn + '.svg', { scale: SKALA });
    scene.load.once(Phaser.Loader.Events.COMPLETE, () => ok());
    scene.load.start();
  });
}

/** Reserven for en figur uden endelig tegning: en ridder i holdets farve. */
function figurTegning(f: Figur): string {
  return f.hold === SPILLER ? 'fig-ridder' : 'fig-fjenderidder';
}

interface Sprite {
  billede: Phaser.GameObjects.Image;
  navn: string;
}

/** En tegning: enten en ramme på billedarket (den endelige grafik) eller en midlertidig tekstur. */
type Tegning = { ark: Ramme } | { tekstur: string };

/** Den endelige tegning af en bygning, hvis den findes: content/bygninger/<navn>/grafik/<fil>.svg (se bygningsFil). */
function bygningsRamme(navn: string, fil: string | undefined): Ramme | undefined {
  return fil ? RAMMER.get(`bygninger/${navn}/${fil}`) : undefined;
}

/** Den endelige tegning af en figur i en tilstand, hvis figuren har endelige tegninger (se figurFil). */
function figurRamme(navn: string, tilstand: Tilstand, billede: number, last?: string): Ramme | undefined {
  const fil = figurFil(tilstand, billede, last, (f) => RAMMER.has(`figurer/${navn}/${f}`));
  return fil ? RAMMER.get(`figurer/${navn}/${fil}`) : undefined;
}


/**
 * Giv et billede en bygnings tegning: den endelige fra billedarket, ellers reserven (hus til 1x1, kaserne til 2x2).
 * Billedets punkt (0, 0) skal sættes på grundens øverste hjørne (tileToScreen(kol - 0,5, raek - 0,5)).
 * Bruges også af baneeditoren.
 */
export function saetBygningsbillede(billede: Phaser.GameObjects.Image, navn: string, fil: string | undefined, s: number): void {
  const ramme = bygningsRamme(navn, fil ?? navn);
  if (ramme) {
    billede.setTexture(ramme.ark, ramme.navn).setOrigin(ramme.ax / ramme.w, ramme.ay / ramme.h).setScale(1);
    return;
  }
  const n = s === 2 ? 'kaserne' : 'hus';
  const ts = BYGNINGER[n];
  const w = ts * 64 + 2 * BYG_PAD;
  const h = ts * 32 + BYG_TOP + 20;
  billede.setTexture('byg-' + n).setOrigin((ts * 32 + BYG_PAD) / w, BYG_TOP / h).setScale(1);
}

export class SpilLag {
  private readonly sprites = new Map<number, Sprite>();
  /** Figurernes plads ved forrige trin, så de glider jævnt mellem trinene. */
  private forrige = new Map<number, { x: number; y: number; h: number }>();
  /** Hvor mange skud hvert opgraderet kanontårn har skudt, så hvert fjerde kan være en vandballon. */
  private readonly skud = new Map<number, number>();
  /** Trampoliner, der lige har skudt en figur op: id og tidspunkt (sekunder i scenen), så dugen kan fjedre. */
  private readonly hop = new Map<number, number>();
  private readonly ringe: Phaser.GameObjects.Graphics;
  private readonly liv: Phaser.GameObjects.Graphics;
  /** Skyggen under figurer i luften: over mure og træer, så den ses, mens figuren flyver over dem. */
  private readonly hopSkygger: Phaser.GameObjects.Graphics;
  private vendt = new Map<number, boolean>();
  /** Byggeriets skygge: grønne og røde tern og en gennemsigtig tegning af bygningen. */
  private readonly skyggeTern: Phaser.GameObjects.Graphics;
  private readonly skyggeBilleder: Phaser.GameObjects.Image[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly v: Verden,
  ) {
    this.ringe = scene.add.graphics().setDepth(DYBDE.ring).setScale(SKALA);
    this.liv = scene.add.graphics().setDepth(DYBDE.liv).setScale(SKALA);
    this.hopSkygger = scene.add.graphics().setDepth(DYBDE.liv - 2).setScale(SKALA);
    this.skyggeTern = scene.add.graphics().setDepth(DYBDE.ring).setScale(SKALA);
  }

  /**
   * Vis, hvor en bygning kommer til at stå: grønt, hvor der er plads (og råd), rødt, hvor der ikke er.
   * Tom liste skjuler skyggen.
   */
  skygge(navn: string, s: number, grunde: { kol: number; raek: number; ok: boolean }[]): void {
    const g = this.skyggeTern;
    g.clear();
    grunde.forEach((t, i) => {
      g.fillStyle(t.ok ? 0x57d163 : 0xff5a4a, 0.5);
      g.lineStyle(3, t.ok ? 0x2e9e4f : 0xd64032, 1);
      const a = tileToScreen(t.kol - 0.5, t.raek - 0.5);
      const pts = [a, tileToScreen(t.kol + s - 0.5, t.raek - 0.5), tileToScreen(t.kol + s - 0.5, t.raek + s - 0.5), tileToScreen(t.kol - 0.5, t.raek + s - 0.5)];
      g.beginPath();
      g.moveTo(pts[0].x, pts[0].y);
      for (const p of pts.slice(1)) g.lineTo(p.x, p.y);
      g.closePath();
      g.fillPath();
      g.strokePath();
      let b = this.skyggeBilleder[i];
      if (!b) {
        b = this.scene.add.image(0, 0, '__DEFAULT');
        this.skyggeBilleder.push(b);
      }
      b.setVisible(true);
      this.saetBygningsbillede(b, navn, navn, s);
      b.setPosition(a.x * SKALA, a.y * SKALA);
      b.setDepth(bygningsDybde({ kol: t.kol, raek: t.raek, s }) + 0.5);
      b.setAlpha(0.6).setTint(t.ok ? 0xc8ffc8 : 0xff8080);
    });
    for (let i = grunde.length; i < this.skyggeBilleder.length; i++) this.skyggeBilleder[i].setVisible(false);
  }

  /** Kaldes lige før et trin i verden: husk, hvor figurerne står. */
  foerTrin(): void {
    this.forrige = new Map(this.v.figurer.map((f) => [f.id, { x: f.x, y: f.y, h: f.ur.hoejde ?? 0 }]));
  }

  /**
   * Tegn verden. `andel` er, hvor langt tiden er nået fra forrige trin mod det næste (0 til 1).
   * `valgt` er de valgte figurer og den valgte bygning.
   */
  tegn(andel: number, valgt: ReadonlySet<number>): void {
    const set = new Set<number>();
    this.ringe.clear();
    this.liv.clear();
    this.hopSkygger.clear();
    for (const b of this.v.bygninger) {
      set.add(b.id);
      this.tegnBygning(b, valgt.has(b.id));
    }
    for (const f of this.v.figurer) {
      if (f.liv <= 0) continue;
      set.add(f.id);
      this.tegnFigur(f, andel, valgt.has(f.id));
    }
    this.tegnKlokker();
    this.tegnKaravaner();
    for (const [id, s] of this.sprites) {
      if (set.has(id)) continue;
      s.billede.destroy();
      this.sprites.delete(id);
      this.vendt.delete(id);
    }
  }

  private sprite(id: number, tegning: Tegning): Phaser.GameObjects.Image {
    const navn = 'ark' in tegning ? 'ark:' + tegning.ark.navn : tegning.tekstur;
    let s = this.sprites.get(id);
    if (!s) {
      s = { billede: this.scene.add.image(0, 0, '__DEFAULT'), navn: '' };
      this.sprites.set(id, s);
    }
    if (s.navn !== navn) {
      if ('ark' in tegning) {
        const r = tegning.ark;
        s.billede.setTexture(r.ark, r.navn).setOrigin(r.ax / r.w, r.ay / r.h);
      } else {
        s.billede.setTexture(tegning.tekstur);
      }
      s.navn = navn;
    }
    return s.billede;
  }

  /**
   * Sæt en bygnings billede: den endelige tegning (filen `fil`), hvis den findes, ellers den midlertidige.
   * Ankeret er det øverste hjørne af bygningens første tern.
   */
  private saetBygningsbillede(billede: Phaser.GameObjects.Image, navn: string, fil: string | undefined, s: number): void {
    saetBygningsbillede(billede, navn, fil, s);
  }

  /** Den tegning, en bygning skal vises med: fjendens udgave, og mure og voldgrave efter naboerne. */
  private bygningsFil(b: Bygning): string | undefined {
    const d = this.v.katalog.bygninger.get(b.navn);
    const nabo = (dk: number, dr: number) => {
      const k = b.kol + dk;
      const r = b.raek + dr;
      return this.v.kort.indenfor(k, r) && this.v.bygningPaa(k, r)?.navn === b.navn;
    };
    const findes = (f: string) => RAMMER.has(`bygninger/${b.navn}/${f}`);
    // En åben port eller vindebro vender samme vej som muren (voldgraven), den sidder i.
    if (this.v.erAaben(b)) {
      const fil = `${b.navn}-aaben-${nabo(0, -1) || nabo(0, 1) ? (nabo(-1, 0) || nabo(1, 0) ? 'x' : 'y') : 'x'}`;
      if (findes(fil)) return fil;
    }
    return bygningsFil(b.navn, b.hold !== SPILLER, !!d?.traekkes, nabo, findes);
  }

  private tegnBygning(b: Bygning, valgt: boolean): void {
    const fil = this.bygningsFil(b);
    let s = this.sprites.get(b.id);
    if (!s) {
      s = { billede: this.scene.add.image(0, 0, '__DEFAULT'), navn: '' };
      this.sprites.set(b.id, s);
    }
    const billede = s.billede;
    const navn = fil ?? '?';
    if (s.navn !== navn) {
      this.saetBygningsbillede(billede, b.navn, fil, b.s);
      s.navn = navn;
    }
    const top = tileToScreen(b.kol - 0.5, b.raek - 0.5);
    billede.setPosition(top.x * SKALA, top.y * SKALA);
    billede.setDepth(bygningsDybde(b));
    billede.setAlpha(b.faerdig ? 1 : 0.55);
    // En trampolin, der lige har skudt en figur op, fjedrer et øjeblik.
    const hoppet = this.hop.get(b.id);
    const fjeder = hoppet === undefined ? 0 : (this.scene.time.now / 1000 - hoppet) / FJEDER_TID;
    if (hoppet !== undefined && fjeder >= 1) this.hop.delete(b.id);
    billede.setScale(1, fjeder > 0 && fjeder < 1 ? 1 - 0.14 * Math.sin(fjeder * Math.PI * 3) * (1 - fjeder) : 1);
    // Fjendens bygninger er røde. Har en bygning ingen rød udgave, farves den rødlig.
    const roed = fil?.endsWith('-fjende') || this.v.katalog.bygninger.get(b.navn)?.kunHold === 'fjende';
    billede.setTint(b.hold !== SPILLER && !roed ? 0xff9a9a : 0xffffff);

    const midt = tileToScreen(b.kol + (b.s - 1) / 2, b.raek + (b.s - 1) / 2);
    if (valgt) this.ring(midt.x, midt.y, b.s * 30, 0xffe14d);
    const hoej = b.s === 1 ? 62 : 84;
    if (!b.faerdig) this.bjaelke(midt.x, top.y - hoej, b.fremdrift, 0x3b8cff, b.s * 26);
    else if (b.maksLiv > 0 && b.liv < b.maksLiv) this.bjaelke(midt.x, top.y - hoej, b.liv / b.maksLiv, b.hold === SPILLER ? 0x57d163 : 0xff5a4a, b.s * 26);
    // En opgraderet bygning har en guldstjerne for hvert niveau over det første.
    const stjerner = this.v.niveau(b) - 1;
    const lav = !!this.v.katalog.bygninger.get(b.navn)?.traekkes;
    const r = lav ? 5 : 7;
    for (let i = 0; i < stjerner; i++) this.stjerne(midt.x + (i - (stjerner - 1) / 2) * r * 2.3, lav ? top.y - 30 : top.y - hoej + 14, r);
  }

  private stjerne(x: number, y: number, r: number): void {
    const punkter: Phaser.Math.Vector2[] = [];
    for (let i = 0; i < 10; i++) {
      const v = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 === 0 ? r : r * 0.45;
      punkter.push(new Phaser.Math.Vector2(x + Math.cos(v) * rr, y + Math.sin(v) * rr));
    }
    this.liv.fillStyle(0xffcf33, 1);
    this.liv.fillPoints(punkter, true);
    this.liv.lineStyle(1.8, 0x2b2420, 1);
    this.liv.strokePoints(punkter, true);
  }

  private tegnFigur(f: Figur, andel: number, valgt: boolean): void {
    const nu = f.ur.hoejde ?? 0;
    const fra = this.forrige.get(f.id) ?? { x: f.x, y: f.y, h: nu };
    const x = fra.x + (f.x - fra.x) * andel;
    const y = fra.y + (f.y - fra.y) * andel;
    // Højden over jorden (i tern) under et hop fra trampolinen. Skyggen bliver på jorden.
    const h = (fra.h + (nu - fra.h) * andel) * HOP_PX;
    const jord = fodpunkt({ x, y, id: f.id });
    const p = { x: jord.x, y: jord.y - h };
    if (h > 0.5) {
      const k = Math.max(0.4, 1 - h / 300);
      this.hopSkygger.fillStyle(0x000000, 0.22);
      this.hopSkygger.fillEllipse(jord.x, jord.y + 1, 26 * k, 12 * k);
    }
    const gaar = Math.abs(f.x - fra.x) + Math.abs(f.y - fra.y) > 1e-4;
    // Hver figur har sit eget lille forspring i gangen, så en gruppe ikke går i takt.
    const tid = this.scene.time.now / 1000 + (f.id % 7) * 0.13;
    const stille = this.v.staarStille(f);
    const tilstand: Tilstand = stille ? 'staa' : gaar ? 'gaa' : f.ordre.t === 'saml' || f.ordre.t === 'byg' ? 'arbejd' : f.ordre.t === 'angrib' ? 'slaa' : 'staa';
    const nr = Math.floor(tid * (tilstand === 'gaa' ? GANG_FART : ARBEJDS_FART));
    const ramme = figurRamme(f.navn, tilstand, nr, f.last?.ressource);
    const billede = this.sprite(f.id, ramme ? { ark: ramme } : { tekstur: figurTegning(f) });
    if (!ramme) billede.setOrigin(62 / 124, 108 / 128);
    // Figuren vender den vej, den går (på skærmen).
    const dx = (f.x - fra.x - (f.y - fra.y)) * 32;
    if (Math.abs(dx) > 0.01) this.vendt.set(f.id, dx < 0);
    const vendt = this.vendt.get(f.id) ?? f.hold !== SPILLER;
    // De midlertidige fjender er tegnet spejlvendt. De endelige tegninger vender altid mod højre.
    const naturlig = !ramme && f.hold !== SPILLER;
    billede.setScale((vendt !== naturlig ? -1 : 1) * FIGUR_SKALA, FIGUR_SKALA);
    billede.setPosition(p.x * SKALA, p.y * SKALA);
    // I luften tegnes figuren over alt på jorden (mure, træer og bygninger).
    // En fjende i ørnens kløer tegnes lige under ørnen, så kløerne holder om hovedet.
    if (f.ur.holdtAf !== undefined) billede.setDepth(figurDybde(x, y, this.v.bygninger) - 0.01);
    else billede.setDepth(h > 0.5 ? DYBDE.liv - 1 : figurDybde(x, y, this.v.bygninger));
    if (valgt) this.ring(jord.x, jord.y, 17, 0xffe14d);
    // Livet vises lige over tegningens ramme, så det ikke dækker hovedet på de store figurer.
    const over = ramme ? (ramme.ay / SKALA) * FIGUR_SKALA - 4 : 66;
    if (f.liv < f.maksLiv) this.bjaelke(p.x, p.y - over, f.liv / f.maksLiv, f.hold === SPILLER ? 0x57d163 : 0xff5a4a, 30);
    // Står den stille og klapper en kat, svæver et hjerte over den.
    if (stille) this.hjerte(p.x, p.y - over - 12 + Math.sin(tid * 5) * 2);
  }

  private hjerte(x: number, y: number): void {
    const g = this.liv;
    for (const [farve, r] of [[0x2b2420, 6.5], [0xff7fae, 4.6]] as const) {
      g.fillStyle(farve, 1);
      g.fillCircle(x - 4, y - 2, r);
      g.fillCircle(x + 4, y - 2, r);
      g.fillTriangle(x - 4 - r * 0.95, y - 0.5, x + 4 + r * 0.95, y - 0.5, x, y + 4 + r * 1.2);
    }
  }

  private ring(x: number, y: number, r: number, farve: number): void {
    this.ringe.lineStyle(6, 0x2b2420, 1);
    this.ringe.strokeEllipse(x, y + 1, r * 2, r * 0.96);
    this.ringe.lineStyle(3.5, farve, 1);
    this.ringe.strokeEllipse(x, y + 1, r * 2, r * 0.96);
  }

  private bjaelke(x: number, y: number, andel: number, farve: number, w: number): void {
    this.liv.fillStyle(0x2b2420, 1);
    this.liv.fillRoundedRect(x - w / 2, y, w, 7, 3);
    this.liv.fillStyle(farve, 1);
    this.liv.fillRoundedRect(x - w / 2 + 1.5, y + 1.5, Math.max(0, (w - 3) * Math.min(1, andel)), 4, 2);
  }

  /** Små tegn for det, der skete: puf, skud og et mærke, hvor figurerne blev sendt hen. */
  vis(h: Haendelse): void {
    const sc = this.scene;
    if (h.t === 'hop') {
      for (const id of this.hop.keys()) if (!this.v.ting(id)) this.hop.delete(id);
      this.hop.set(h.trampolin, sc.time.now / 1000);
      return;
    }
    if (h.t === 'puf' || h.t === 'vaeltet') {
      const p = h.t === 'puf' ? fodpunkt(h) : tileToScreen(h.kol, h.raek);
      const sky = sc.add.circle(p.x * SKALA, (p.y - 20) * SKALA, 18 * SKALA, 0xffffff, 0.9).setDepth(DYBDE.tegn);
      sc.tweens.add({ targets: sky, scale: 2, alpha: 0, duration: 350, onComplete: () => sky.destroy() });
    } else if (h.t === 'slag') {
      const fra = this.v.ting(h.fra);
      const til = this.v.ting(h.til);
      if (!fra || !til) return;
      const angreb = this.v.egenskaber(fra).angreb;
      if (!angreb || angreb.raekkevidde <= 1.5) return;
      const a = this.punkt(fra);
      const b = this.punkt(til);
      // Hangarskibet sender et lille fly, der flyver hen over målet og hjem igen.
      const flyRamme = fra.slags === 'figur' && fra.navn === 'hangarskib' ? bygningsRamme('havn', 'fly') : undefined;
      if (flyRamme) {
        const fly = sc.add.image(a.x * SKALA, (a.y - 40) * SKALA, flyRamme.ark, flyRamme.navn).setDepth(DYBDE.tegn).setFlipX(b.x < a.x);
        sc.tweens.add({
          targets: fly,
          x: b.x * SKALA,
          y: (b.y - 70) * SKALA,
          duration: 700,
          ease: 'Sine.easeInOut',
          yoyo: true,
          onYoyo: () => fly.setFlipX(!fly.flipX),
          onComplete: () => fly.destroy(),
        });
        return;
      }
      // Et opgraderet kanontårn skyder med ildkugler, og hvert fjerde skud er en vandballon (som i version 1).
      let farve = 0x2b2420;
      let r = 4;
      if (fra.slags === 'bygning' && this.v.egenskaber(fra).opgraderes?.kunUdseende && this.v.niveau(fra) >= 2) {
        const nr = (this.skud.get(fra.id) ?? 0) + 1;
        this.skud.set(fra.id, nr);
        [farve, r] = nr % 4 === 0 ? [0x4fb6ea, 7] : [0xff7a1a, 6];
      }
      const pil = sc.add.circle(a.x * SKALA, (a.y - 40) * SKALA, r * SKALA, farve).setDepth(DYBDE.tegn).setStrokeStyle(r > 4 ? 2 * SKALA : 0, 0x2b2420);
      sc.tweens.add({ targets: pil, x: b.x * SKALA, y: (b.y - 25) * SKALA, duration: 180, onComplete: () => pil.destroy() });
    } else if (h.t === 'karavane') {
      const marked = this.v.ting(h.id);
      const ramme = bygningsRamme('markedsplads', 'aesel-0');
      if (!marked || !ramme) return;
      const billede = this.scene.add.image(0, 0, ramme.ark, ramme.navn).setOrigin(ramme.ax / ramme.w, ramme.ay / ramme.h);
      this.karavaner.push({ id: h.id, start: this.v.tid, billede });
    } else if (h.t === 'klokke') {
      const taarn = this.v.ting(h.id);
      if (!taarn) return;
      this.klokker.set(h.id, this.v.tid);
      // spillerens tårn viser også, hvilken fjende det har set
      const maal = this.v.ting(h.maal);
      if (maal && taarn.hold === SPILLER) {
        const m = this.punkt(maal);
        this.maerke(m.x, m.y, 0xff5a4a);
      }
    }
  }

  /** Æsler på vej til markedet med en gave: markedets id, hvornår de kom (spillets tid), og billedet. */
  private readonly karavaner: { id: number; start: number; billede: Phaser.GameObjects.Image }[] = [];

  /** Æslet går de sidste tern hen til markedet og forsvinder i en lille sky, når gaven er afleveret. */
  private tegnKaravaner(): void {
    for (let i = this.karavaner.length - 1; i >= 0; i--) {
      const k = this.karavaner[i];
      const m = this.v.ting(k.id);
      const alder = this.v.tid - k.start;
      if (!m || m.slags !== 'bygning' || alder > KARAVANE_TID || alder < 0) {
        k.billede.destroy();
        this.karavaner.splice(i, 1);
        if (m && m.slags === 'bygning' && alder > KARAVANE_TID) this.vis({ t: 'puf', id: k.id, navn: 'aesel', hold: m.hold, x: m.kol + m.s - 0.5, y: m.raek + m.s + 0.2 });
        continue;
      }
      // fra tre tern ude (nede til venstre på skærmen) op til lige foran markedet; tegnet vendt mod højre
      const x = m.kol + m.s - 0.5;
      const y = m.raek + m.s + 0.2 + 3 * (1 - alder / KARAVANE_TID);
      const p = fodpunkt({ x, y });
      const fil = Math.floor(alder * 4) % 2 ? 'aesel-1' : 'aesel-0';
      const ramme = bygningsRamme('markedsplads', fil);
      if (ramme) k.billede.setFrame(ramme.navn);
      k.billede.setPosition(p.x * SKALA, p.y * SKALA).setScale(FIGUR_SKALA).setDepth(figurDybde(x, y, this.v.bygninger));
    }
  }

  /** Udkigstårne, hvis klokke ringer nu, og hvornår den begyndte (spillets tid). */
  private readonly klokker = new Map<number, number>();

  /** En guldklokke, der svinger over udkigstårnet i to sekunder, tegnet hvert billede ligesom hjertet. */
  private tegnKlokker(): void {
    const nu = this.v.tid;
    for (const [id, start] of this.klokker) {
      const taarn = this.v.ting(id);
      const alder = nu - start;
      if (!taarn || alder > KLOKKE_TID) {
        this.klokker.delete(id);
        continue;
      }
      // over tårnets tegning, så den ses, uanset hvor højt tårnet er
      const p = this.punkt(taarn);
      const billede = this.sprites.get(id)?.billede;
      const y = billede ? billede.getBounds().top / SKALA : p.y - 120;
      this.klokke(p.x, y - 40, Math.sin((alder / 0.44) * Math.PI * 2) * 0.4);
    }
  }

  /** Klokken med ophænget i (x, y), drejet vinkel (radianer) om det, og lydbølger til begge sider. */
  private klokke(x: number, y: number, vinkel: number): void {
    const g = this.liv;
    const c = Math.cos(vinkel);
    const s = Math.sin(vinkel);
    const drej = (px: number, py: number) => new Phaser.Math.Vector2(x + px * c - py * s, y + px * s + py * c);
    const form = (t: number) => {
      const pkt = [];
      for (let i = 0; i <= 10; i++) {
        const a = Math.PI + (Math.PI * i) / 10;
        pkt.push(drej(Math.cos(a) * (11 + t), 12 + Math.sin(a) * (11 + t)));
      }
      pkt.push(drej(12 + t, 22), drej(17 + t, 26), drej(17 + t, 30 + t), drej(-17 - t, 30 + t), drej(-17 - t, 26), drej(-12 - t, 22));
      return pkt;
    };
    g.fillStyle(0x2b2420, 1);
    g.fillPoints(form(3), true);
    g.fillStyle(0xffc83d, 1);
    g.fillPoints(form(0), true);
    g.fillStyle(0x2b2420, 1);
    const k = drej(0, 33);
    g.fillCircle(k.x, k.y, 4.5);
    g.fillRect(x - 2, y - 4, 4, 6);
    // lydbølger: tre korte streger til hver side (Graphics.arc i en Graphics, der tegnes forfra hvert billede,
    // fik hele laget til at forsvinde, så det er lige streger)
    g.lineStyle(3, 0x2b2420, 0.75);
    for (const side of [-1, 1]) {
      for (const [dx, dy] of [[24, 8], [30, 18], [24, 28]] as const) {
        g.lineBetween(x + side * dx, y + dy, x + side * (dx + 8), y + dy + (dy - 18) * 0.6);
      }
    }
  }

  /** Et mærke på jorden, hvor figurerne blev sendt hen (grønt) eller på det, de skal angribe (rødt). */
  maerke(x: number, y: number, farve: number): void {
    const sc = this.scene;
    const g = sc.add.graphics().setDepth(DYBDE.ring).setPosition(x * SKALA, y * SKALA);
    g.lineStyle(5 * SKALA, farve, 1);
    g.strokeEllipse(0, 0, 44 * SKALA, 22 * SKALA);
    sc.tweens.add({ targets: g, scale: 0.3, alpha: 0, duration: 450, onComplete: () => g.destroy() });
  }

  private punkt(t: Figur | Bygning): { x: number; y: number } {
    return t.slags === 'figur' ? fodpunkt(t) : tileToScreen(t.kol + (t.s - 1) / 2, t.raek + (t.s - 1) / 2);
  }

  /** Fjern alt fra scenen. */
  luk(): void {
    for (const s of this.sprites.values()) s.billede.destroy();
    this.sprites.clear();
    this.ringe.destroy();
    this.liv.destroy();
    this.hopSkygger.destroy();
    this.skyggeTern.destroy();
    for (const b of this.skyggeBilleder) b.destroy();
    for (const k of this.karavaner) k.billede.destroy();
    this.karavaner.length = 0;
  }
}
