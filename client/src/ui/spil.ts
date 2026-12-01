/**
 * Spillet på skærmen: kobler kernen (Verden) til kortet (KortScene), tegningerne (SpilLag), styringen og menuen.
 *
 * Tiden går i kernens faste trin (TRIN). Visningen tegner hvert billede og lader figurerne glide mellem trinene.
 */
import Phaser from 'phaser';
import { SPILLER, type Resultat } from '../core/indhold';
import { TRIN, type Verden } from '../core/verden';
import type { KortScene } from '../render/KortScene';
import { tileToScreen } from '../render/iso';
import { SpilLag } from '../render/SpilLag';
import { Hud, visPause, visSlut, type HudData } from './hud';
import { Styring, type TrykSvar } from './styring';

/** Højst så mange trin pr. billede, så en langsom iPad ikke går i stå for at indhente tiden. */
const MAKS_TRIN_PR_BILLEDE = 8;
export const FARTER = [1, 2];

export interface SpilValg {
  bane: string;
  /** Til banevalget (efter slut eller fra pausen). */
  tilBanevalg(): void;
  /** Start banen forfra. */
  igen(): void;
}

export class Spil {
  readonly styring: Styring;
  readonly lag: SpilLag;
  readonly hud: Hud;
  pause = false;
  fart = 1;
  private akk = 0;
  private kort: HTMLElement | null = null;
  private slut: Resultat | null = null;
  private readonly opdater = (_t: number, delta: number) => this.billede(delta);
  private readonly tryk = (wx: number, wy: number) => this.paaKortet(wx, wy);

  constructor(
    readonly scene: KortScene,
    readonly v: Verden,
    private readonly stage: HTMLElement,
    private readonly valg: SpilValg,
  ) {
    this.styring = new Styring(v);
    this.lag = new SpilLag(scene, v);
    this.hud = new Hud(stage, {
      pause: () => this.saetPause(!this.pause),
      fart: () => (this.fart = FARTER[(FARTER.indexOf(this.fart) + 1) % FARTER.length]),
      alle: () => {
        if (this.styring.alle() > 0) return void window.StjaerLyd?.tryk();
        window.StjaerLyd?.forkert();
        this.hud.ryst('alle');
      },
      gruppe: (i) => {
        if (this.styring.gruppe(i) !== 'intet') return void window.StjaerLyd?.tryk();
        window.StjaerLyd?.forkert();
        this.hud.ryst(`gruppe-${i + 1}`);
      },
      gemGruppe: (i) => this.styring.gemGruppe(i),
      visValgt: () => {
        const m = this.styring.midte();
        if (m) this.scene.kamera.centrer(m.x, m.y);
      },
      traen: (navn) => this.traen(navn),
      fravaelg: () => (this.styring.valgtBygning = null),
    });
    scene.events.on(Phaser.Scenes.Events.UPDATE, this.opdater);
    scene.game.events.on('aos-tryk', this.tryk);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.luk());

    // Kameraet starter over spillerens borg.
    const borg = v.hjerter(SPILLER)[0];
    if (borg) {
      const p = tileToScreen(borg.kol + (borg.s - 1) / 2, borg.raek + (borg.s - 1) / 2);
      scene.kamera.centrer(p.x, p.y);
    }
    this.lag.tegn(0, new Set());
  }

  get bane(): string {
    return this.valg.bane;
  }

  saetPause(p: boolean): void {
    if (this.slut) return;
    this.pause = p;
    this.kort?.remove();
    this.kort = p
      ? visPause(
          this.stage,
          () => this.saetPause(false),
          () => this.valg.tilBanevalg(),
        )
      : null;
  }

  /** Lad tiden gå (til tests og fejlfinding): kør et antal sekunder frem med det samme. */
  spol(sekunder: number): void {
    const n = Math.round(sekunder / TRIN);
    for (let i = 0; i < n && !this.slut; i++) this.etTrin();
    this.lag.tegn(1, this.valgtSaet());
  }

  private traen(navn: string): void {
    const b = this.styring.bygning();
    if (!b) return;
    const svar = this.v.traen(b.id, navn);
    if (svar === 'ok') {
      window.StjaerLyd?.tryk();
      return;
    }
    window.StjaerLyd?.forkert();
    this.hud.ryst(`laver-${navn}`);
    if (svar === 'ingen-plads') this.hud.blink('folk');
    if (svar === 'for-dyr') {
      const d = this.v.katalog.figurer.get(navn);
      const r = this.v.ressourcer(SPILLER);
      if (d && d.pris.trae > r.trae) this.hud.blink('trae');
      if (d && d.pris.guld > r.guld) this.hud.blink('guld');
    }
  }

  private paaKortet(wx: number, wy: number): void {
    if (this.pause || this.slut) return;
    const svar: TrykSvar = this.styring.tryk(wx, wy);
    switch (svar.t) {
      case 'sendt':
      case 'saml': {
        const p = tileToScreen(svar.kol, svar.raek);
        this.lag.maerke(p.x, p.y, 0x57d163);
        window.StjaerLyd?.tryk();
        break;
      }
      case 'angrib':
      case 'byg': {
        const t = this.v.ting(svar.id);
        if (t) {
          const p = t.slags === 'figur' ? tileToScreen(t.x - 0.5, t.y - 0.5) : tileToScreen(t.kol + (t.s - 1) / 2, t.raek + (t.s - 1) / 2);
          this.lag.maerke(p.x, p.y, svar.t === 'angrib' ? 0xff5a4a : 0x3b8cff);
        }
        window.StjaerLyd?.tryk();
        break;
      }
      case 'valgt':
        window.StjaerLyd?.tryk();
        break;
    }
  }

  private etTrin(): void {
    this.lag.foerTrin();
    this.v.trin();
    for (const h of this.v.tagHaendelser()) {
      if (h.t === 'tomt') this.scene.tegnTernIgen(h.kol, h.raek);
      else if (h.t === 'slut') this.visSlut(h.resultat);
      else this.lag.vis(h);
    }
    this.styring.ryd();
  }

  private billede(delta: number): void {
    const trin = TRIN * 1000;
    if (!this.pause && !this.slut) {
      this.akk += Math.min(delta, 250) * this.fart;
      let n = 0;
      while (this.akk >= trin && n < MAKS_TRIN_PR_BILLEDE && !this.slut) {
        this.etTrin();
        this.akk -= trin;
        n++;
      }
      if (n === MAKS_TRIN_PR_BILLEDE) this.akk = Math.min(this.akk, trin);
    }
    this.lag.tegn(this.pause || this.slut ? 1 : Math.min(1, this.akk / trin), this.valgtSaet());
    this.hud.opdater(this.hudData());
  }

  private valgtSaet(): Set<number> {
    const s = new Set(this.styring.valgt);
    if (this.styring.valgtBygning !== null) s.add(this.styring.valgtBygning);
    return s;
  }

  hudData(): HudData {
    const v = this.v;
    const st = this.styring;
    const r = v.ressourcer(SPILLER);
    const b = st.bygning();
    const laver = b && b.hold === SPILLER ? v.egenskaber(b).laver : [];
    return {
      ressourcer: { trae: r.trae, guld: r.guld },
      befolkning: v.befolkning(SPILLER),
      valgt: { navn: st.flestAf(st.valgt), antal: st.valgt.length },
      grupper: st.grupper.map((g) => ({ navn: st.flestAf(g), antal: g.length })),
      bygning: b
        ? {
            navn: b.navn,
            faerdig: b.faerdig,
            laver: laver.map((navn) => {
              const d = v.katalog.figurer.get(navn)!;
              return { navn, pris: d.pris, kanBetale: v.kanBetale(SPILLER, d.pris), iKoe: b.koe.filter((k) => k.figur === navn).length };
            }),
          }
        : null,
      pause: this.pause,
      fart: this.fart,
    };
  }

  private visSlut(resultat: Resultat): void {
    this.slut = resultat;
    this.kort?.remove();
    this.kort = visSlut(
      this.stage,
      resultat,
      () => this.valg.igen(),
      () => this.valg.tilBanevalg(),
    );
    if (resultat === 'vundet') window.StjaerLyd?.tryk();
    else window.StjaerLyd?.forkert();
  }

  get resultat(): Resultat | null {
    return this.slut;
  }

  private lukket = false;

  luk(): void {
    if (this.lukket) return;
    this.lukket = true;
    this.scene.events.off(Phaser.Scenes.Events.UPDATE, this.opdater);
    this.scene.game.events.off('aos-tryk', this.tryk);
    this.kort?.remove();
    this.hud.luk();
    this.lag.luk();
  }
}
