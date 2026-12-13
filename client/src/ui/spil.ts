/**
 * Spillet på skærmen: kobler kernen (Verden) til kortet (KortScene), tegningerne (SpilLag), styringen og menuen.
 *
 * Tiden går i kernens faste trin (TRIN). Visningen tegner hvert billede og lader figurerne glide mellem trinene.
 */
import Phaser from 'phaser';
import { SPILLER, type Resultat } from '../core/indhold';
import { stjernerFor } from '../core/fremskridt';
import { aabnede, byggemenu, erAabnet } from '../core/trappe';
import { TRIN, type Bygning, type Verden } from '../core/verden';
import type { KortScene } from '../render/KortScene';
import { tileToScreen, TILE_H } from '../render/iso';
import { SpilLag } from '../render/SpilLag';
import { Hud, lyd, visPause, visSlut, type HudData } from './hud';
import { bygBillede, tegning } from './billeder';
import { Styring, type TrykSvar } from './styring';
import { lydFor } from './lydvalg';
import { visNyIAlbum } from './album';
import type { Tern } from '../core/sti';
import type { Tegner } from '../render/KortScene';

/** Højst så mange trin pr. billede, så en langsom iPad ikke går i stå for at indhente tiden. */
const MAKS_TRIN_PR_BILLEDE = 8;
export const FARTER = [1, 2];

export interface SpilValg {
  bane: string;
  /** Til banevalget (efter slut eller fra pausen). */
  tilBanevalg(): void;
  /** Start banen forfra. */
  igen(): void;
  /** Banen er slut (vundet eller tabt). */
  slut?(resultat: Resultat): void;
  /** Barnet har lavet en figur. Giver true, hvis den er ny i albummet. */
  lavet?(navn: string): boolean;
}

export class Spil {
  readonly styring: Styring;
  readonly lag: SpilLag;
  readonly hud: Hud;
  pause = false;
  /** Tiden står stille uden pausekort (den fælles burgermenu er åben). */
  holdt = false;
  fart = 1;
  private akk = 0;
  private kort: HTMLElement | null = null;
  private slut: Resultat | null = null;
  private readonly opdater = (_t: number, delta: number) => this.billede(delta);
  private readonly tryk = (wx: number, wy: number) => this.paaKortet(wx, wy);
  /** Byggemenuen er åben, og hvad der er valgt i den. */
  private bygAaben = false;
  private bygValgt: string | null = null;
  /** Skyggens tern: grunden for en bygning, eller hele linjen for en mur, der trækkes. */
  private skyggeTern: Tern[] = [];
  private linjeStart: Tern | null = null;
  /** En finger flytter skyggen lige nu (så er hammeren skjult). */
  private fingerNede = false;
  private readonly tegner: Tegner = {
    ned: (wx, wy) => this.tegnNed(wx, wy),
    flyt: (wx, wy) => this.tegnFlyt(wx, wy),
    op: (wx, wy) => this.tegnOp(wx, wy),
    annuller: () => {
      this.fingerNede = false;
      this.linjeStart = null;
      if (this.traekkes()) this.skyggeTern = [];
    },
    kantGlid: () => this.traekkes(),
  };

  constructor(
    readonly scene: KortScene,
    readonly v: Verden,
    private readonly stage: HTMLElement,
    private readonly valg: SpilValg,
  ) {
    // Banens egne figurer (arbejderne fra start) er ikke lavet af barnet: de tæller ikke i albummet.
    for (const h of v.tagHaendelser()) if (h.t !== 'lavet') v.haendelse(h);
    this.styring = new Styring(v);
    this.tjekTrappe();
    this.lag = new SpilLag(scene, v);
    this.hud = new Hud(stage, {
      pause: () => this.saetPause(!this.pause),
      fart: () => (this.fart = FARTER[(FARTER.indexOf(this.fart) + 1) % FARTER.length]),
      alle: () => {
        if (this.styring.alle() > 0) return void lyd.tryk();
        lyd.forkert();
        this.hud.ryst('alle');
      },
      visValgt: () => {
        const m = this.styring.midte();
        if (m) this.scene.kamera.centrer(m.x, m.y);
      },
      traen: (navn) => this.traen(navn),
      handel: (fra) => {
        if (this.v.handel(SPILLER, fra)) lyd.tryk();
        else lyd.forkert();
      },
      port: () => {
        const b = this.styring.bygning();
        if (b && this.v.skiftPort(b.id)) lyd.plop();
        else lyd.forkert();
      },
      opgrader: () => {
        const b = this.styring.bygning();
        if (b && this.v.opgrader(b.id) > 0) lyd.plop();
        else lyd.forkert();
      },
      fravaelg: () => (this.styring.valgtBygning = null),
      aabnByg: () => {
        this.bygAaben = true;
        this.styring.valgtBygning = null;
      },
      lukByg: () => this.lukByg(),
      vaelgByg: (navn) => this.vaelgByg(navn),
      hammer: () => this.bekraeftByg(),
      fjern: () => {
        if (this.styring.fjern()) lyd.tryk();
        else lyd.forkert();
      },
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

  // ---------- Byggeri ----------

  private traekkes(): boolean {
    return !!this.bygValgt && !!this.v.katalog.bygninger.get(this.bygValgt)?.traekkes;
  }

  /** Talen siger, hvad en ting er, første gang barnet trykker på den i denne bane. */
  private readonly sagt = new Set<string>();
  private sigFoersteGang(navn: string): void {
    // Kun et ord, der faktisk blev sagt, tæller (er lyden slukket, siges det næste gang).
    if (!this.sagt.has(navn) && lyd.sig(navn)) this.sagt.add(navn);
  }

  /** Trappen: det, der var åbnet sidst, og det, der er åbnet siden og ikke er prøvet endnu (de knapper får en stjerne). */
  private aabnet: Set<string> | null = null;
  private readonly nye = new Set<string>();

  /** Er et nyt trin åbnet? Så lyder der en fanfare, og de nye knapper får en stjerne. */
  private tjekTrappe(): void {
    const nu = new Set(aabnede(this.v, SPILLER));
    const foer = this.aabnet;
    this.aabnet = nu;
    if (!foer) return;
    const friske = [...nu].filter((n) => !foer.has(n));
    for (const n of friske) this.nye.add(n);
    if (friske.length > 0) lyd.spil('ny');
  }

  /** Byggemenuens knapper: de åbne, og det næste trin med lås. */
  private bygMenu(): Pick<HudData['byg'], 'bygninger' | 'noegle'> {
    const m = byggemenu(this.v, SPILLER);
    return {
      noegle: m.noegle,
      bygninger: m.punkter.map((p) => ({ navn: p.navn, pris: p.pris, kanBetale: this.v.kanBetale(SPILLER, p.pris), laast: p.laast, ny: this.nye.has(p.navn) })),
    };
  }

  private vaelgByg(navn: string): void {
    if (this.bygValgt !== navn) this.sigFoersteGang(navn);
    if (!erAabnet(this.v, SPILLER, navn)) {
      // Låst: navnet siges, og nøglebygningens knap hopper, så barnet ser, hvad der skal bygges først.
      lyd.forkert();
      const noegle = this.v.katalog.bygninger.get(navn)?.kraever;
      if (noegle) this.hud.ryst(`byg-${noegle}`);
      this.hud.ryst('byg-noegle');
      return;
    }
    this.nye.delete(navn);
    if (this.bygValgt === navn) {
      this.fravaelgByg();
      return;
    }
    this.bygValgt = navn;
    this.linjeStart = null;
    // Skyggen viser sig midt på skærmen, så barnet kan se den med det samme.
    this.skyggeTern = this.traekkes() ? [] : [this.styring.grund(navn, this.scene.kamera.x, this.scene.kamera.y)];
    this.scene.saetTegner(this.tegner);
  }

  private fravaelgByg(): void {
    this.bygValgt = null;
    this.fingerNede = false;
    this.skyggeTern = [];
    this.linjeStart = null;
    this.scene.saetTegner(null);
  }

  private lukByg(): void {
    this.fravaelgByg();
    this.bygAaben = false;
  }

  private tegnNed(wx: number, wy: number): void {
    if (!this.bygValgt) return;
    this.fingerNede = true;
    const t = this.styring.grund(this.bygValgt, wx, wy);
    if (this.traekkes()) this.linjeStart = t;
    this.skyggeTern = [t];
  }

  private tegnFlyt(wx: number, wy: number): void {
    if (!this.bygValgt) return;
    const t = this.styring.grund(this.bygValgt, wx, wy);
    this.skyggeTern = this.traekkes() && this.linjeStart ? Styring.linje(this.linjeStart, t) : [t];
  }

  /** Fingeren slipper: skyggen bliver liggende, og hammeren viser sig. Først hammeren bygger. */
  private tegnOp(wx: number, wy: number): void {
    this.fingerNede = false;
    if (!this.bygValgt) return;
    this.tegnFlyt(wx, wy);
    this.linjeStart = null;
  }

  /** Hammeren er trykket: byg der, hvor skyggen ligger. */
  bekraeftByg(): void {
    const navn = this.bygValgt;
    if (!navn || this.pause || this.slut || this.skyggeTern.length === 0 || this.fingerNede) return;
    if (this.traekkes()) {
      const antal = this.styring.bygLinje(navn, this.skyggeTern);
      if (antal > 0) {
        lyd.tryk();
        this.skyggeTern = [];
      } else this.forkertByg(navn);
      return;
    }
    const [kol, raek] = this.skyggeTern[0];
    const svar = this.styring.byg(navn, kol, raek);
    if (typeof svar === 'object') {
      lyd.tryk();
      this.fravaelgByg();
    } else this.forkertByg(navn);
  }

  private forkertByg(navn: string): void {
    lyd.forkert();
    this.hud.ryst('hammer');
    const d = this.v.katalog.bygninger.get(navn);
    const r = this.v.ressourcer(SPILLER);
    if (d && d.pris.trae > r.trae) this.hud.blink('trae');
    if (d && d.pris.guld > r.guld) this.hud.blink('guld');
  }

  /** Byggemenuen lige nu (til browsertestene). */
  bygNu(): { aaben: boolean; valgt: string | null } {
    return { aaben: this.bygAaben, valgt: this.bygValgt };
  }

  /** Skyggen lige nu (til browsertestene): bygningen og ternene med grønt (ok) eller rødt. */
  skyggeNu(): { navn: string | null; grunde: { kol: number; raek: number; ok: boolean }[] } {
    const navn = this.bygValgt;
    if (!navn) return { navn, grunde: [] };
    const grunde = this.traekkes()
      ? this.styring.linjeSkygge(navn, this.skyggeTern)
      : this.skyggeTern.map(([kol, raek]) => ({ kol, raek, ok: this.styring.kanBygge(navn, kol, raek) }));
    return { navn, grunde };
  }

  /** Hvor hammeren står (CSS-pixel), og om der kan bygges. Ingen hammer, mens fingeren tegner. */
  hammerNu(): { x: number; y: number; ok: boolean } | null {
    const navn = this.bygValgt;
    if (!navn || this.fingerNede || this.scene.kortFingre > 0 || this.skyggeTern.length === 0 || this.pause || this.slut) return null;
    const s = this.v.katalog.bygninger.get(navn)?.stoerrelse ?? 1;
    const [kol, raek] = this.skyggeTern[this.skyggeTern.length - 1];
    const p = tileToScreen(kol + (s - 1) / 2, raek + (s - 1) / 2);
    // Over bygningen, så fingeren ikke dækker den.
    const side = this.scene.tilSide(p.x, p.y - TILE_H * (s + 2.5));
    return { ...side, ok: this.skyggeNu().grunde.some((g) => g.ok) };
  }

  private tegnSkygge(): void {
    const navn = this.bygValgt;
    if (!navn || this.skyggeTern.length === 0) {
      this.lag.skygge('', 1, []);
      return;
    }
    const s = this.v.katalog.bygninger.get(navn)?.stoerrelse ?? 1;
    this.lag.skygge(navn, s, this.skyggeNu().grunde);
  }

  saetPause(p: boolean): void {
    if (this.slut) return;
    this.pause = p;
    if (p) this.lukByg();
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
    this.sigFoersteGang(navn);
    const svar = this.v.traen(b.id, navn);
    if (svar === 'ok') {
      lyd.tryk();
      return;
    }
    lyd.forkert();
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
        lyd.tryk();
        break;
      }
      case 'angrib':
      case 'byg': {
        const t = this.v.ting(svar.id);
        if (t) {
          const p = t.slags === 'figur' ? tileToScreen(t.x - 0.5, t.y - 0.5) : tileToScreen(t.kol + (t.s - 1) / 2, t.raek + (t.s - 1) / 2);
          this.lag.maerke(p.x, p.y, svar.t === 'angrib' ? 0xff5a4a : 0x3b8cff);
        }
        lyd.tryk();
        break;
      }
      case 'valgt': {
        lyd.tryk();
        const t = this.v.ting(svar.id);
        if (t) this.sigFoersteGang(t.navn);
        // Tryk på en arbejder viser alt det, den kan bygge (som i Borgvogterne). Alt andet lukker byggemenuen.
        if (t?.slags === 'figur' && t.hold === SPILLER && this.v.egenskaber(t).bygger) this.bygAaben = true;
        else this.lukByg();
        break;
      }
    }
  }

  private etTrin(): void {
    this.lag.foerTrin();
    this.v.trin();
    for (const h of this.v.tagHaendelser()) {
      const l = lydFor(h, this.v);
      if (l) lyd.spil(l);
      if (h.t === 'bygget' && h.hold === SPILLER) this.tjekTrappe();
      if (h.t === 'lavet' && h.hold === SPILLER && this.valg.lavet?.(h.navn)) visNyIAlbum(this.hud.rod, h.navn);
      if (h.t === 'tomt') this.scene.tegnTernIgen(h.kol, h.raek);
      else if (h.t === 'slut') this.visSlut(h.resultat);
      else this.lag.vis(h);
    }
    this.styring.ryd();
  }

  private billede(delta: number): void {
    const trin = TRIN * 1000;
    if (!this.pause && !this.holdt && !this.slut) {
      this.akk += Math.min(delta, 250) * this.fart;
      let n = 0;
      while (this.akk >= trin && n < MAKS_TRIN_PR_BILLEDE && !this.slut) {
        this.etTrin();
        this.akk -= trin;
        n++;
      }
      if (n === MAKS_TRIN_PR_BILLEDE) this.akk = Math.min(this.akk, trin);
    }
    this.lag.tegn(this.pause || this.holdt || this.slut ? 1 : Math.min(1, this.akk / trin), this.valgtSaet());
    this.tegnSkygge();
    this.hud.opdater(this.hudData());
    this.hud.hammer(this.hammerNu());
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
      bygning: b
        ? {
            navn: b.navn,
            faerdig: b.faerdig,
            laver: laver.map((navn) => {
              const d = v.katalog.figurer.get(navn)!;
              return { navn, pris: d.pris, kanBetale: v.kanBetale(SPILLER, d.pris), iKoe: b.koe.filter((k) => k.figur === navn).length };
            }),
            marked: markedData(v, b),
            port: portData(v, b),
            opgrader: opgraderData(v, b),
          }
        : null,
      pause: this.pause,
      fart: this.fart,
      byg: {
        aaben: this.bygAaben,
        valgt: this.bygValgt,
        ...this.bygMenu(),
      },
      kanFjernes: !this.bygAaben && st.kanFjernes(),
    };
  }

  private visSlut(resultat: Resultat): void {
    this.slut = resultat;
    this.lukByg();
    this.kort?.remove();
    this.valg.slut?.(resultat);
    lyd.sig(resultat);
    this.kort = visSlut(
      this.stage,
      resultat,
      stjernerFor(this.v.t.svaerhed),
      () => this.valg.igen(),
      () => this.valg.tilBanevalg(),
    );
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
    this.scene.saetTegner(null);
    this.kort?.remove();
    this.hud.luk();
    this.lag.luk();
  }
}

/** Kan den valgte bygning laves om til en port eller bro? Knappen viser det, den bliver til. */
function portData(v: Verden, b: Bygning): NonNullable<HudData['bygning']>['port'] {
  if (!v.kanSkiftePort(b)) return undefined;
  const fil = v.erAaben(b) ? b.navn : `${b.navn}-aaben-x`;
  return { billede: tegning('bygninger', b.navn, fil) ?? bygBillede(b.navn) };
}

/** Kan den valgte bygning opgraderes? Knappen viser bygningen, det næste niveau og prisen. */
function opgraderData(v: Verden, b: Bygning): NonNullable<HudData['bygning']>['opgrader'] {
  const p = v.kanOpgradere(b) ? v.opgraderPris(b) : null;
  if (!p) return undefined;
  // En mur opgraderes som hele stykket: knappen viser prisen for det hele. Er der kun råd til en del, tages så meget.
  const alt = v.opgraderSaet(b).map((x) => v.opgraderPris(x)!);
  const sum = { trae: alt.reduce((s, x) => s + x.trae, 0), guld: alt.reduce((s, x) => s + x.guld, 0) };
  return { billede: bygBillede(b.navn), niveau: v.niveau(b) + 1, pris: sum, kanBetale: v.kanBetale(SPILLER, p) };
}

/** Markedets byttekurs, hvis den valgte bygning er spillerens marked, og om der er nok at give. */
function markedData(v: Verden, b: Bygning): NonNullable<HudData['bygning']>['marked'] {
  const m = b.hold === SPILLER ? v.egenskaber(b).marked : undefined;
  if (!m) return undefined;
  const r = v.ressourcer(SPILLER);
  return { ...m, kan: { trae: r.trae >= m.give, guld: r.guld >= m.give } };
}
