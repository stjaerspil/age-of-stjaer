/**
 * Baneeditoren på skærmen (fase 9), som i designets tavle "Baneeditor":
 *
 * - Øverst: tilbage, fortryd og forfra. I midten banens titel: tre billeder, barnet vælger (ingen fri tekst).
 * - Til venstre: terrænet, der males med én finger (græs, skov, vand, vadested, bjerg, guld, lava efter landskabet),
 *   og en hånd, der flytter kortet (til mus på en PC). To fingre flytter og zoomer altid kortet.
 * - Til højre: egen borg og fjendens borg eller port (træk dem på plads, tryk på en fjende for at fjerne den),
 *   banetype, størrelse og landskab.
 * - Nederst: om banen kan spilles (borg, fjende, træ og guld med flueben eller kryds), GEM og en stor PRØV-knap.
 *
 * Al logik ligger i core/editor.ts. Her kobles den til kortet (KortScene og EditorLag) og til knapperne.
 * Kun tryk: ingen hover, højreklik eller tastatur. CSP: ingen style-attributter, alt udseende i style.css.
 */
import type { Bane } from '../core/bane';
import { BaneEditor, DELE, EDITOR_BANETYPER, EGEN_BORG, nyBane, STOERRELSER, type Del, type Status } from '../core/editor';
import type { Katalog } from '../core/indhold';
import type { Kort, Terraen } from '../core/kort';
import type { Tern } from '../core/sti';
import { albumFigurer } from '../core/album';
import type { KortScene, Tegner } from '../render/KortScene';
import { EditorLag } from '../render/EditorLag';
import { screenToTileF, tileToScreen } from '../render/iso';
import { tegnForhaand } from '../render/forhaand';
import { billede, bygBillede, el, figurBillede, ikon, knap, lyd } from '../ui/hud';

export interface EditorHandlinger {
  /** Vis kortet med dette terræn og landskab (scenen startes forfra). Giver scenen, når den er klar. */
  visKort(kort: Kort, landskab: string): Promise<KortScene>;
  /** Til startskærmen. */
  tilbage(): void;
  /** Spil banen (Tiled-JSON). Den er tjekket og kan spilles. */
  proev(tiled: string): void;
  /** Gem banen på iPad'en. Giver false, hvis det ikke kunne lade sig gøre (fuldt lager). */
  gem(tiled: string): boolean;
  /** Banen er ændret: gem kladden. */
  kladde(tiled: string): void;
}

type Vaerktoej = { slags: 'mal'; terraen: Terraen } | { slags: 'byg'; hvad: 'borg' | 'fjende' } | { slags: 'haand' };

const TYPE_IKON: Record<string, string> = { 'vaelt-borgen': 'vaelt', 'hold-stand': 'holdstand' };
const DEL_BILLEDE = (d: Del, fjende: string): string =>
  d === 'borg' ? bygBillede(EGEN_BORG) : d === 'fjende' ? bygBillede(fjende) : ikon(d);

/** Et lille billede af et landskab (til landskabsknappen): et stykke kort i landskabets farver. */
const landskabsBilleder = new Map<string, HTMLCanvasElement>();
function landskabsBillede(navn: string, katalog: Katalog): HTMLCanvasElement {
  let c = landskabsBilleder.get(navn);
  if (!c) {
    const b: Bane = { ...nyBane({ stoerrelse: 24, landskab: navn, banetype: 'vaelt-borgen', froe: 5 }, katalog), ting: [] };
    c = tegnForhaand(b, katalog, bygBillede);
    landskabsBilleder.set(navn, c);
  }
  // Et lærred kan kun stå ét sted på siden: hver knap får sin egen kopi.
  return kopiLaerred(c);
}
function kopiLaerred(c: HTMLCanvasElement): HTMLCanvasElement {
  const ny = document.createElement('canvas');
  ny.width = c.width;
  ny.height = c.height;
  ny.getContext('2d')?.drawImage(c, 0, 0);
  return ny;
}

export class Editor {
  readonly model: BaneEditor;
  private scene: KortScene | null = null;
  private lag: EditorLag | null = null;
  private vaerktoej: Vaerktoej = { slags: 'mal', terraen: 'skov' };
  private readonly rod: HTMLElement;
  private readonly venstre: HTMLElement;
  private readonly hoejre: HTMLElement;
  private readonly titel: HTMLElement;
  private readonly statusLinje: HTMLButtonElement;
  private readonly fortrydKnap: HTMLButtonElement;
  private vaelger: HTMLElement | null = null;
  private statusNu: Status | null = null;
  private kladdeUr = 0;
  private lukket = false;
  private lukketKladde = false;
  /** Hver genstart af kortet får et nummer: kun den nyeste laver tegnelaget. */
  private genstart = 0;

  /** En streg med penslen: det sidste tern og om noget er ændret. */
  private streg: { sidst: Tern; aendret: boolean } | null = null;
  /** En bygning, der trækkes: hvilken (indeks, -1 for en ny), hvor den startede, og hvor den er nu. */
  private traek: { navn: string; flytter: number; paa: number; start: Tern; kol: number; raek: number; flyttet: boolean } | null = null;

  private readonly tegner: Tegner = {
    ned: (wx, wy) => this.ned(wx, wy),
    flyt: (wx, wy) => this.flyt(wx, wy),
    op: () => this.op(),
    annuller: () => this.annuller(),
  };

  constructor(
    stage: HTMLElement,
    bane: Bane,
    private readonly katalog: Katalog,
    private readonly h: EditorHandlinger,
  ) {
    this.model = new BaneEditor(bane, katalog);
    this.fortrydKnap = knap('knap', 'fortryd', [billede(ikon('viskelaeder'))], () => this.fortryd());
    this.titel = el('div', 'ed-titel');
    this.venstre = el('div', 'ed-venstre rul');
    this.hoejre = el('div', 'ed-hoejre rul');
    this.statusLinje = knap('ed-status', 'status', [], () => this.visFejl());
    const top = el(
      'div',
      'ed-top',
      el(
        'div',
        'ed-gruppe',
        knap('knap', 'tilbage', [billede(ikon('tilbage'))], () => {
          lyd.tryk();
          this.gemKladdeNu();
          this.h.tilbage();
        }),
        this.fortrydKnap,
      ),
      this.titel,
      el(
        'div',
        'ed-gruppe',
        knap('knap', 'forfra', [billede(ikon('skrald'))], () => {
          lyd.plop();
          this.model.forfra((Math.random() * 2 ** 31) >>> 0);
          void this.alt();
        }),
      ),
    );
    const bund = el(
      'div',
      'ed-bund',
      this.statusLinje,
      el(
        'div',
        'ed-gruppe',
        knap('knap ed-gem', 'gem', [billede(ikon('gem'))], () => this.gem()),
        knap('ed-proev', 'proev', [billede(ikon('play'))], () => this.proev()),
      ),
    );
    this.rod = el('div', 'editor', top, this.venstre, this.hoejre, bund);
    stage.append(this.rod);
    this.byggKnapper();
    void this.alt();
  }

  /** Luk editoren (kladden gemmes). */
  luk(): void {
    if (this.lukket) return;
    this.gemKladdeNu();
    this.lukket = true;
    this.lukketKladde = true;
    this.scene?.saetTegner(null);
    this.rod.remove();
  }

  // ---------- Kortet ----------

  /** Tegn kortet forfra (ny størrelse, nyt landskab, forfra eller fortryd af sådan et skridt). */
  private async alt(): Promise<void> {
    this.byggKnapper();
    this.opdater();
    const nr = ++this.genstart;
    const scene = await this.h.visKort(this.model.bane.kort, this.model.bane.landskab);
    // Lukket, eller en nyere genstart er på vej (to tryk i samme billede): så laver den tegnelaget.
    if (this.lukket || nr !== this.genstart) return;
    this.scene = scene;
    this.lag = new EditorLag(scene, this.katalog);
    scene.saetTegner(this.vaerktoej.slags === 'haand' ? null : this.tegner);
    // Det meste af kortet kan ses fra start, men borgene skal stadig kunne ses.
    scene.saetZoom(Math.max(scene.status().minZoom, 0.3));
    this.opdater();
  }

  /** Tegn nogle tern igen (penslen, eller jorden under en bygning, der er sat). */
  private ternIgen(tern: readonly Tern[]): void {
    if (tern.length > 0) this.scene?.tegnTerneneIgen(tern);
  }

  private ternVed(wx: number, wy: number): Tern {
    const t = screenToTileF(wx, wy);
    return [Math.round(t.col), Math.round(t.row)];
  }

  private ned(wx: number, wy: number): void {
    const v = this.vaerktoej;
    const t = this.ternVed(wx, wy);
    if (v.slags === 'mal') {
      this.model.husk();
      const a = this.model.mal(t[0], t[1], v.terraen);
      this.streg = { sidst: t, aendret: a.length > 0 };
      this.ternIgen(a);
      return;
    }
    if (v.slags !== 'byg') return;
    const navn = v.hvad === 'borg' ? EGEN_BORG : this.model.fjende;
    const paa = this.model.tingPaa(t[0], t[1]);
    const ting = this.model.bane.ting;
    const flytter = paa >= 0 && ting[paa].navn === navn ? paa : navn === EGEN_BORG ? ting.findIndex((x) => x.navn === EGEN_BORG) : -1;
    const [kol, raek] = this.grund(navn, wx, wy);
    this.traek = { navn, flytter, paa, start: t, kol, raek, flyttet: false };
    this.visTraek();
  }

  private flyt(wx: number, wy: number): void {
    const v = this.vaerktoej;
    const t = this.ternVed(wx, wy);
    if (v.slags === 'mal' && this.streg) {
      const a = this.model.malLinje(this.streg.sidst, t, v.terraen);
      this.streg.sidst = t;
      if (a.length > 0) this.streg.aendret = true;
      this.ternIgen(a);
      return;
    }
    const tr = this.traek;
    if (!tr) return;
    [tr.kol, tr.raek] = this.grund(tr.navn, wx, wy);
    if (t[0] !== tr.start[0] || t[1] !== tr.start[1]) tr.flyttet = true;
    this.visTraek();
  }

  private op(): void {
    if (this.streg) {
      if (!this.streg.aendret) this.model.glem();
      else lyd.plop();
      this.streg = null;
      this.efterAendring();
      return;
    }
    const tr = this.traek;
    if (!tr) return;
    this.traek = null;
    this.lag?.skygge(null);
    const ting = this.model.bane.ting;
    if (!tr.flyttet && tr.paa >= 0 && tr.paa === tr.flytter && tr.navn === EGEN_BORG) {
      // Et tryk på borgen uden at trække flytter den ikke.
      this.lag?.tegnTing(ting);
      return;
    }
    if (!tr.flyttet && tr.paa >= 0 && ting[tr.paa].navn === tr.navn && tr.navn !== EGEN_BORG) {
      // Et tryk på en fjende fjerner den.
      this.model.fjern(tr.paa);
      lyd.plop();
    } else {
      const a = this.model.placer(tr.navn, tr.kol, tr.raek, tr.flytter);
      if (a) {
        lyd.plop();
        this.ternIgen(a);
      } else lyd.forkert();
    }
    this.efterAendring();
  }

  /** En finger mere (et knib): stregen, fingeren var i gang med, fortrydes. */
  private annuller(): void {
    if (this.streg) {
      if (this.streg.aendret) {
        const a = this.model.fortryd();
        if (a && !a.alt) this.ternIgen(a.tern);
      } else this.model.glem();
      this.streg = null;
    }
    this.traek = null;
    this.lag?.skygge(null);
    this.opdater();
  }

  /** Grunden til en bygning med midten under fingeren. */
  private grund(navn: string, wx: number, wy: number): Tern {
    const s = this.katalog.bygninger.get(navn)?.stoerrelse ?? 1;
    const t = screenToTileF(wx, wy);
    return [Math.round(t.col - (s - 1) / 2), Math.round(t.row - (s - 1) / 2)];
  }

  private visTraek(): void {
    const tr = this.traek;
    if (!tr || !this.lag) return;
    const ok = this.model.kanStaa(tr.navn, tr.kol, tr.raek, tr.flytter) && (tr.flytter >= 0 || !this.model.fuldt);
    this.lag.tegnTing(this.model.bane.ting, tr.flytter);
    this.lag.skygge({ navn: tr.navn, kol: tr.kol, raek: tr.raek, ok });
  }

  // ---------- Knapperne ----------

  private vaelg(v: Vaerktoej): void {
    this.vaerktoej = v;
    this.scene?.saetTegner(v.slags === 'haand' ? null : this.tegner);
    this.byggKnapper();
  }

  private erValgt(v: Vaerktoej): boolean {
    const n = this.vaerktoej;
    if (v.slags !== n.slags) return false;
    if (v.slags === 'mal' && n.slags === 'mal') return v.terraen === n.terraen;
    if (v.slags === 'byg' && n.slags === 'byg') return v.hvad === n.hvad;
    return true;
  }

  /** Knapperne i siderne og titlen, efter landskab, banetype og størrelse. */
  private byggKnapper(): void {
    const m = this.model;
    const b = m.bane;
    // Penslens terræn skal findes i landskabet (vand findes ikke på vulkanen).
    const v = this.vaerktoej;
    if (v.slags === 'mal' && !m.terraen.includes(v.terraen)) this.vaerktoej = { slags: 'mal', terraen: m.terraen.includes('skov') ? 'skov' : m.terraen[0] };

    const vk = (klasse: string, navn: string, indhold: (Node | string)[], hvad: Vaerktoej, ord?: string) => {
      const k = knap(klasse, navn, indhold, () => {
        lyd.tryk();
        if (ord) lyd.sig(ord);
        this.vaelg(hvad);
      });
      k.classList.toggle('on', this.erValgt(hvad));
      return k;
    };
    this.venstre.replaceChildren(
      ...m.terraen.map((t) => vk('ed-terraen', `mal-${t}`, [billede(ikon(`terr-${t}`))], { slags: 'mal', terraen: t }, t)),
      vk('ed-terraen ed-haand', 'haand', [billede(ikon('haand'))], { slags: 'haand' }),
    );

    const valg = <T extends string | number>(klasse: string, navn: string, indhold: (Node | string)[], on: boolean, tryk: () => void, ord?: T) => {
      const k = knap(klasse, navn, indhold, () => {
        lyd.tryk();
        if (typeof ord === 'string') lyd.sig(ord);
        tryk();
      });
      k.classList.toggle('on', on);
      return k;
    };
    this.hoejre.replaceChildren(
      el(
        'div',
        'ed-raekke',
        vk('ed-ting', 'byg-borg', [billede(bygBillede(EGEN_BORG))], { slags: 'byg', hvad: 'borg' }, EGEN_BORG),
        vk('ed-ting', 'byg-fjende', [billede(bygBillede(m.fjende))], { slags: 'byg', hvad: 'fjende' }, m.fjende),
      ),
      el(
        'div',
        'ed-raekke',
        ...EDITOR_BANETYPER.map((type) =>
          valg('ed-ting', `banetype-${type}`, [billede(ikon(TYPE_IKON[type]))], b.banetype === type, () => {
            if (m.saetBanetype(type)) {
              this.byggKnapper();
              this.efterAendring();
            }
          }, type),
        ),
      ),
      el(
        'div',
        'ed-stoerrelser',
        ...Object.entries(STOERRELSER).map(([navn, n]) =>
          valg('ed-stoerrelse', `stoerrelse-${navn}`, [billede(ikon(`str-${navn}`))], m.n === n, () => {
            if (m.saetStoerrelse(n, (Math.random() * 2 ** 31) >>> 0)) void this.alt().then(() => this.efterAendring());
          }, navn),
        ),
      ),
      knap('ed-landskab', 'landskab', [landskabsBillede(b.landskab, this.katalog)], () => {
        lyd.tryk();
        this.visLandskaber();
      }),
    );

    const titel = b.titel ?? [];
    this.titel.replaceChildren(
      ...[0, 1, 2].map((i) =>
        knap('ed-titel-plads', `titel-${i + 1}`, titel[i] ? [billede(figurBillede(titel[i]))] : [billede(ikon('stjerne-tom'))], () => {
          lyd.tryk();
          this.visTitelValg(i);
        }),
      ),
    );
  }

  /** Vælg et billede til titlen blandt figurerne. */
  private visTitelValg(plads: number): void {
    this.visVaelger(
      albumFigurer(this.katalog).map((navn) =>
        knap('ed-valg', `titel-${navn}`, [billede(figurBillede(navn))], () => {
          lyd.tryk();
          lyd.sig(navn);
          this.model.saetTitel(plads, navn);
          this.lukVaelger();
          this.byggKnapper();
          this.efterAendring();
        }),
      ),
    );
  }

  private visLandskaber(): void {
    this.visVaelger(
      [...this.katalog.landskaber.keys()].map((navn) => {
        const k = knap(`ed-valg ed-valg-land`, `landskab-${navn}`, [landskabsBillede(navn, this.katalog)], () => {
          lyd.tryk();
          lyd.sig(navn);
          this.lukVaelger();
          if (this.model.saetLandskab(navn)) void this.alt().then(() => this.efterAendring());
        });
        k.classList.toggle('on', navn === this.model.bane.landskab);
        return k;
      }),
    );
  }

  private visVaelger(knapper: HTMLElement[]): void {
    this.lukVaelger();
    const tavle = el('div', 'ed-vaelger-tavle rul', ...knapper);
    tavle.addEventListener('click', (e) => e.stopPropagation());
    this.vaelger = el('div', 'ed-vaelger', tavle);
    this.vaelger.addEventListener('click', () => this.lukVaelger());
    this.rod.append(this.vaelger);
  }

  private lukVaelger(): void {
    this.vaelger?.remove();
    this.vaelger = null;
  }

  // ---------- Fortryd, status, prøv og gem ----------

  private fortryd(): void {
    const a = this.model.fortryd();
    if (!a) {
      lyd.forkert();
      return;
    }
    lyd.tryk();
    if (a.alt) {
      void this.alt().then(() => this.efterAendring());
      return;
    }
    this.ternIgen(a.tern);
    this.byggKnapper();
    this.efterAendring();
  }

  /** Banen er ændret: tjek den igen, vis status og fjendens vej, og gem kladden lidt senere. */
  private efterAendring(): void {
    this.opdater();
    window.clearTimeout(this.kladdeUr);
    this.kladdeUr = window.setTimeout(() => this.gemKladdeNu(), 600);
  }

  /** Gem kladden nu (også når siden lukkes eller lægges i baggrunden). */
  gemKladdeNu(): void {
    if (this.lukketKladde) return;
    window.clearTimeout(this.kladdeUr);
    this.h.kladde(this.model.tilTiled());
  }

  /** Vis bygningerne, fjendens vej og status. */
  private opdater(): void {
    const m = this.model;
    const s = m.status();
    this.statusNu = s;
    this.lag?.tegnTing(m.bane.ting);
    this.lag?.vej(s.ok ? m.vej() : null);
    this.lag?.fejl(s.ok ? null : (s.sted ?? null));
    this.fortrydKnap.classList.toggle('off', !m.kanFortryde);
    this.statusLinje.classList.toggle('ok', s.ok);
    this.statusLinje.dataset.ok = String(s.ok);
    this.statusLinje.replaceChildren(
      billede(ikon(s.ok ? 'ok' : 'nej'), 'ed-status-ikon'),
      ...DELE.map((d) => {
        const del = el('span', `ed-del${s.dele[d] ? '' : ' fejl'}`, billede(DEL_BILLEDE(d, m.fjende)));
        del.dataset.del = d;
        if (!s.dele[d]) del.append(billede(ikon('nej'), 'ed-del-nej'));
        return del;
      }),
    );
    this.rod.dataset.ok = String(s.ok);
  }

  /** Banen kan ikke spilles: ryst linjen og vis stedet på kortet. */
  private visFejl(): void {
    const s = this.statusNu;
    if (!s || s.ok) {
      lyd.tryk();
      return;
    }
    lyd.forkert();
    ryst(this.statusLinje);
    if (s.sted && this.scene) {
      const p = tileToScreen(s.sted.kol + 0.5, s.sted.raek + 0.5);
      this.scene.kamera.centrer(p.x, p.y);
    }
  }

  private proev(): void {
    if (!this.model.status().ok) return this.visFejl();
    lyd.tryk();
    this.gemKladdeNu();
    this.h.proev(this.model.tilTiled());
  }

  private gem(): void {
    if (!this.model.status().ok) return this.visFejl();
    const gem = this.rod.querySelector<HTMLElement>('.ed-gem');
    if (this.h.gem(this.model.tilTiled())) {
      lyd.plop();
      gem?.classList.remove('gemt');
      void gem?.offsetWidth;
      gem?.classList.add('gemt');
    } else {
      lyd.forkert();
      if (gem) ryst(gem);
    }
  }
}

function ryst(k: HTMLElement): void {
  k.classList.remove('ryst');
  void k.offsetWidth;
  k.classList.add('ryst');
}
