import Phaser from 'phaser';
import './style.css';
import { gemPortalBane, hentPortalBane, hentPortalBaner, logInd, NO_PLAYER, portalAdresse, PortalFejl, startTop, topTilbage, type Mig } from './portal';
import { KortScene, type KortStatus } from './render/KortScene';
import { katalog } from './content';
import { INDBYGGEDE_BANER } from './content/baner';
import { laesTiled, skrivTiled, type Bane } from './core/bane';
import { aabnBane } from './core/validering';
import { hentGrafik } from './render/SpilLag';
import { alleVektorer, hentBilleder } from './render/billedark';
import { RAMMER, SKALA } from './render/tegninger';
import { tileToScreen } from './render/iso';
import { fodpunkt } from './ui/styring';
import { Spil } from './ui/spil';
import { lyd } from './ui/hud';
import { lydspiller } from './ui/lydspiller';
import { musik } from './ui/musik';
import { visStart, type StartBane, type StartSide } from './ui/start';
import { tegnForhaand, tegnForhaandKlar, terraenFarve } from './render/forhaand';
import { bygBillede, figurBillede } from './ui/billeder';
import { browserStore } from './core/profil';
import { erAaben, gemFremskridt, gemSpil, hentFremskridt, hentGemtSpil, sletGemtSpil, vundet } from './core/fremskridt';
import { Verden } from './core/verden';
import { albumFigurer, hentAlbum, tilAlbum } from './core/album';
import { visAlbum } from './ui/album';
import type { Resultat, Svaerhed } from './core/indhold';
import { Editor } from './editor/editor';
import { EDITOR_BANETYPER, nyBane, STOERRELSER } from './core/editor';
import { egenNavn, findEgenBane, flytGaestBaner, gemEgenBane, gemKladde, hentEgenBane, hentEgneBaner, hentKladde, kladdeGemt, nyKladde, redKladde, sletEgenBane } from './core/egnebaner';
import {
  BANE_TYPE,
  deltNavn,
  erDeltNavn,
  gemDelt,
  hentDelte,
  laesPortalListe,
  lokalStatus,
  pakBane,
  portalTitel,
  saetDelEfterLogin,
  tagDelEfterLogin,
  udpakBane,
  type PortalBane,
} from './core/faellesbaner';

// Safari må ikke zoome hele siden (knib eller dobbelttryk) eller vise sin egen menu. Kortet zoomer selv.
for (const type of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick', 'contextmenu']) {
  document.addEventListener(type, (e) => e.preventDefault(), { passive: false });
}
// Træk for at genindlæse og at skubbe hele siden: ingen berøring må rulle siden.
// Kun en strimmel med knapper må rulle sidelæns, hvis der er flere knapper, end der er plads til.
document.addEventListener(
  'touchmove',
  (e) => {
    if (!(e.target instanceof Element && e.target.closest('.strimmel-knapper, .rul'))) e.preventDefault();
  },
  { passive: false },
);

/**
 * Hvem spiller? Fremskridt og gemt spil hører til profilen, så startskærmen venter på svaret fra portalen
 * (højst et par sekunder; uden svar spilles der som gæst). Kommer svaret senere, vises startskærmen igen.
 */
let ventetidOver = false;
/** Hvem spiller (fra portalen). Uden svar: ingen spiller. */
let mig: Mig = NO_PLAYER;
/** Svaret på, hvem der spiller: med det samme, eller senere, hvis den fælles top kom frem efter ventetiden. */
function migKendt(m: Mig): void {
  mig = m;
  document.body.dataset.player = m.player?.id ?? '';
  // Musikken er et punkt i burgermenuen. Valget hører til profilen, så det laves, når vi ved, hvem der spiller.
  musik.lavPunkt();
  // Svarede portalen først efter ventetiden, og står startskærmen fremme, vises den igen med profilens stjerner.
  if (ventetidOver && banevalg) visBaner();
}
const migKlar = startTop(migKendt).then(migKendt);
// Spillet står stille, mens burgermenuen er åben.
let menuAaben = false;
window.addEventListener('stjaer:menu', (e) => {
  menuAaben = !!(e as CustomEvent<{ aaben?: boolean }>).detail?.aaben;
  if (spil) spil.holdt = menuAaben;
});
const venterPaaMig = () =>
  Promise.race([
    migKlar,
    new Promise<void>((ok) =>
      window.setTimeout(() => {
        ventetidOver = true;
        ok();
      }, 6000),
    ),
  ]);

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

// ---------- Startskærmen, banerne og det gemte spil ----------

/** ?kort=proeve viser kun prøvekortet fra fase 2 (kameraets browsertests). ?bane=<navn> starter en bane med det samme. */
const params = new URLSearchParams(location.search);
const kunKort = params.get('kort') === 'proeve';
let spil: Spil | null = null;
let banevalg: HTMLElement | null = null;
let editor: Editor | null = null;
/** Hvor startskærmen står (forsiden, en liste eller en bane), så den står samme sted, når den vises igen. */
let startSide: StartSide = { side: 'forside' };
/** Den bane, PRØV i editoren spiller (Tiled-JSON). */
let proevBane: string | null = null;
const PROEV = 'proev';

/** Fremskridt og gemt spil ligger i localStorage pr. profil (gæst uden login). */
const lager = browserStore();
const spiller = () => document.body.dataset.player || null;
musik.start(lager, spiller);

// Banerne i den rækkefølge, de spilles ("nr" i banen). Sandkassen har sin egen knap.
const baner = Object.entries(INDBYGGEDE_BANER)
  .flatMap(([navn, json]) => {
    const l = laesTiled(json);
    return l.bane ? [{ navn, bane: l.bane, nr: l.bane.tal.nr || 1000 }] : [];
  })
  .sort((a, b) => a.nr - b.nr || a.navn.localeCompare(b.navn));
const medFjender = baner.filter((b) => b.bane.banetype !== 'sandkasse');
const sandkasse = baner.find((b) => b.bane.banetype === 'sandkasse')?.navn ?? null;
const forhaand = new Map<string, HTMLCanvasElement>();

function visBaner(): void {
  const varISpil = !!spil || !!editor;
  gemNu();
  spil?.luk();
  spil = null;
  lukEditor();
  iSpil(null);
  // Bag startskærmen vises prøvekortet igen, uden den gamle banes rester.
  if (varISpil) {
    game.registry.remove('kort');
    game.registry.remove('landskab');
    game.registry.remove('landskabFarver');
    scene().scene.restart();
  }
  banevalg?.remove();
  stage.querySelector('.album')?.remove();
  // På startskærmen går den fælles tilbage-pil ud til kortet.
  topTilbage(null);
  const f = hentFremskridt(lager, spiller());
  const navne = medFjender.map((b) => b.navn);
  const startBaner: StartBane[] = medFjender.map((b, i) => {
    let c = forhaand.get(b.navn);
    if (!c) forhaand.set(b.navn, (c = tegnForhaand(b.bane, katalog, bygBillede)));
    return { navn: b.navn, banetype: b.bane.banetype, landskab: b.bane.landskab, forhaand: c, stjerner: f.stjerner[b.navn] ?? 0, aaben: erAaben(f, navne, i) };
  });
  // Børnenes egne baner fra editoren (nyeste først). En bane, der ikke kan læses, vises ikke.
  const delteLokalt = hentDelte(lager, spiller());
  const egne: StartBane[] = hentEgneBaner(lager, spiller()).flatMap((e) => {
    const navn = egenNavn(e.id);
    const tiled = hentEgenBane(lager, spiller(), e.id);
    const l = tiled ? laesTiled(tiled) : null;
    if (!l?.bane) return [];
    let c = forhaand.get(navn);
    if (!c) forhaand.set(navn, (c = tegnForhaand(l.bane, katalog, bygBillede)));
    const titel = (l.bane.titel ?? []).filter((t) => katalog.figurer.has(t)).map(figurBillede);
    // Delt i portalen? Så vises status (venter, godkendt, afvist). Ellers kan den deles.
    const status = lokalStatus(delteLokalt, e.id, portalBaner);
    // En delt bane deles aldrig igen (heller ikke når den er faldet ud af portalens liste over de 100 nyeste).
    const kanDele = !delteLokalt[e.id] && !sender.has(e.id);
    return [{ navn, banetype: l.bane.banetype, landskab: l.bane.landskab, forhaand: c, stjerner: f.stjerner[navn] ?? 0, aaben: true, titel, status, kanDele }];
  });
  // De fælles baner i portalen: godkendte fra alle, og de ventende, som spilleren selv har lavet (admin ser alle ventende).
  const delte: StartBane[] = portalBaner
    .filter((p) => p.status !== 'afvist')
    .map((p) => {
      const navn = deltNavn(p.id);
      return {
        navn,
        banetype: '',
        landskab: 'skoven',
        forhaand: p.billede,
        stjerner: f.stjerner[navn] ?? 0,
        aaben: true,
        titel: p.titel.map(figurBillede),
        skaber: p.skaber,
        status: p.status === 'venter' ? p.status : null,
      };
    });
  banevalg = visStart(
    stage,
    { baner: startBaner, sandkasse, gemt: !!hentGemtSpil(lager, spiller()), egne, delte, side: startSide },
    {
      spil: (navn, s) => {
        // Den sidst valgte sværhed huskes (?bane= og FORTSÆT bruger den).
        gemFremskridt(lager, spiller(), { ...hentFremskridt(lager, spiller()), svaerhed: s });
        if (navn.startsWith('egen-')) startEgen(navn, s);
        else if (erDeltNavn(navn)) void startDelt(navn, s);
        else startBane(navn, s);
      },
      editor: (navn) => {
        if (!navn) return aabnEditor(hentKladde(lager, spiller()), 'kladde');
        if (navn.startsWith('egen-')) return aabnEditor(hentEgenBane(lager, spiller(), navn.slice('egen-'.length)), 'ret');
        // En fælles bane rettes som barnets egen, nye bane.
        const vist = banevalg;
        void hentDelt(navn.slice('delt-'.length)).then((t) => {
          if (banevalg !== vist) return;
          if (!t) return void lyd.forkert();
          aabnEditor(t, 'ret');
        });
      },
      del: (navn) => void del(navn),
      slet: (navn) => {
        sletEgenBane(lager, spiller(), navn.slice('egen-'.length));
        forhaand.delete(navn);
        // banens stjerner skal ikke ligge tilbage
        const fr = hentFremskridt(lager, spiller());
        if (navn in fr.stjerner) {
          const { [navn]: _, ...stjerner } = fr.stjerner;
          gemFremskridt(lager, spiller(), { ...fr, stjerner });
        }
      },
      side: (s) => {
        const ny = s.side !== startSide.side;
        startSide = s;
        // De fælles baner hentes igen, når mine eller alles baner vises (de kan være godkendt siden sidst).
        if (ny && (s.side === 'mine' || s.side === 'alle')) void opdaterPortal();
      },
      tilbage: (gaa) => topTilbage(gaa),
      fortsaet,
      album: () => {
        // I albummet går tilbage-pilen til forsiden (lukker albummet), som albummets egen pil.
        const a = visAlbum(stage, { figurer: albumFigurer(katalog), fundet: hentAlbum(lager, spiller()), lydFor: (n) => katalog.figurer.get(n)?.lyd }, () => topTilbage(null));
        topTilbage(() => {
          a.remove();
          topTilbage(null);
        });
      },
    },
  );
}

function startBane(navn: string, svaerhed: Svaerhed): void {
  const aaben = aabnBane(INDBYGGEDE_BANER[navn], katalog, { svaerhed, froe: (Math.random() * 2 ** 31) >>> 0 });
  if (!aaben.verden) {
    // En ødelagt bane startes ikke (planen afsnit 5). Det sker kun, hvis en indbygget bane er gået i stykker.
    lyd.forkert();
    return;
  }
  // Et nyt spil erstatter det gemte (der er kun plads til ét).
  sletGemtSpil(lager, spiller());
  startVerden(navn, aaben.verden);
}

/** En af børnenes egne baner. Den tjekkes, før den startes, og en ødelagt bane startes ikke. */
function startEgen(navn: string, svaerhed: Svaerhed): void {
  const tiled = hentEgenBane(lager, spiller(), navn.slice('egen-'.length));
  const aaben = tiled ? aabnBane(tiled, katalog, { svaerhed, froe: (Math.random() * 2 ** 31) >>> 0 }) : null;
  if (!aaben?.verden) return void lyd.forkert();
  startVerden(navn, aaben.verden, { igen: () => startEgen(navn, svaerhed) });
}

// ---------- Fælles baner i portalen (fase 10) ----------

/** Banerne i portalen, som de var sidst, de blev hentet. */
let portalBaner: PortalBane[] = [];
/** Er listen hentet? */
let portalHentet = false;
/** Barnets baner (lokalt id), der er ved at blive sendt til portalen: de kan ikke deles en gang til imens. */
const sender = new Set<string>();
/** De fælles baners Tiled-JSON, når de er hentet (portalens id -> bane). */
const deltData = new Map<string, string>();
const figurNavne = [...katalog.figurer.keys()];

/** Hent listen fra portalen. Har den ændret sig, og står startskærmen fremme, vises den igen. */
async function opdaterPortal(): Promise<void> {
  if (!window.Stjaer) return;
  try {
    const ny = laesPortalListe(await hentPortalBaner(BANE_TYPE), portalAdresse(), figurNavne);
    const aendret = !portalHentet || JSON.stringify(ny) !== JSON.stringify(portalBaner);
    portalBaner = ny;
    portalHentet = true;
    if (aendret && banevalg && !stage.querySelector('.album')) visBaner();
  } catch {
    // Ingen forbindelse til portalen: de fælles baner vises bare ikke.
  }
}

/** En fælles banes Tiled-JSON (hentes fra portalen første gang), eller null. */
async function hentDelt(id: string): Promise<string | null> {
  const gemt = deltData.get(id);
  if (gemt) return gemt;
  try {
    const t = udpakBane(await hentPortalBane(id));
    if (t) deltData.set(id, t);
    return t;
  } catch {
    return null;
  }
}

/** Spil en fælles bane. Den tjekkes, før den startes, og en ødelagt bane startes ikke (ingen servervalidering). */
async function startDelt(navn: string, svaerhed: Svaerhed): Promise<void> {
  const vist = banevalg;
  const tiled = await hentDelt(navn.slice('delt-'.length));
  // Barnet kan have trykket på noget andet, mens banen blev hentet.
  if (vist && banevalg !== vist) return;
  const aaben = tiled ? aabnBane(tiled, katalog, { svaerhed, froe: (Math.random() * 2 ** 31) >>> 0 }) : null;
  if (!aaben?.verden) return void lyd.forkert();
  startVerden(navn, aaben.verden, { igen: () => void startDelt(navn, svaerhed) });
}

/** Billedet af banen, som sendes med til portalen (PNG, højst ca. 190 KB). */
async function portalBillede(bane: Bane): Promise<string> {
  let c = await tegnForhaandKlar(bane, katalog, bygBillede);
  let png = c.toDataURL('image/png');
  while (png.length * 0.75 > 190_000 && c.width > 64) {
    const mindre = document.createElement('canvas');
    mindre.width = Math.round(c.width / 2);
    mindre.height = Math.round(c.height / 2);
    mindre.getContext('2d')?.drawImage(c, 0, 0, mindre.width, mindre.height);
    c = mindre;
    png = c.toDataURL('image/png');
  }
  return png;
}

/**
 * DEL: send en af barnets baner til portalen, hvor den venter på Martins godkendelse. Uden login huskes banen, og
 * barnet sendes til portalens login; banen deles, når barnet kommer tilbage.
 */
async function del(navn: string): Promise<void> {
  const lokal = navn.slice('egen-'.length);
  const tiled = hentEgenBane(lager, spiller(), lokal);
  if (!tiled || !aabnBane(tiled, katalog, { svaerhed: 'normal', froe: 1 }).verden || !window.Stjaer) {
    lyd.forkert();
    return visBaner();
  }
  // Har portalen ikke svaret endnu (startskærmen venter højst 6 sekunder), ventes der lidt på svaret.
  if (!mig.player) await Promise.race([migKlar, new Promise((ok) => window.setTimeout(ok, 4000))]);
  if (!mig.player) {
    saetDelEfterLogin(lager, tiled, Date.now());
    return logInd(mig);
  }
  await send(tiled, lokal, true);
  if (banevalg) visBaner();
}

/** Send banen. `maaLogeInd`: ved 401 sendes barnet til login (ikke lige efter et login, så der ikke kommer en løkke). */
async function send(tiled: string, lokal: string, maaLogeInd: boolean): Promise<boolean> {
  const l = laesTiled(tiled);
  if (!l.bane || sender.has(lokal) || hentDelte(lager, spiller())[lokal]) return false;
  sender.add(lokal);
  try {
    const svar = await gemPortalBane(BANE_TYPE, portalTitel(l.bane.titel), pakBane(tiled), await portalBillede(l.bane));
    const ny = laesPortalListe([svar], portalAdresse(), figurNavne)[0];
    if (!ny) throw new PortalFejl(0);
    gemDelt(lager, spiller(), lokal, ny.id);
    portalBaner = [ny, ...portalBaner.filter((p) => p.id !== ny.id)];
    deltData.set(ny.id, tiled);
    lyd.spil('bygget');
    return true;
  } catch (e) {
    if (maaLogeInd && e instanceof PortalFejl && e.status === 401) {
      // Logget ud imens: log ind, og del bagefter.
      saetDelEfterLogin(lager, tiled, Date.now());
      logInd(mig);
    } else lyd.forkert();
    return false;
  } finally {
    sender.delete(lokal);
  }
}

/**
 * Når portalen har svaret: baner, barnet lavede uden login, flyttes over til profilen, en bane, der ventede på
 * login, deles, og de fælles baner hentes.
 */
function efterLogin(): void {
  const id = mig.player?.id;
  if (id) {
    flytGaestBaner(lager, id);
    const tiled = tagDelEfterLogin(lager, Date.now());
    if (tiled) {
      // Banen er normalt flyttet fra gæsten til profilen lige før: brug den, i stedet for at lave en kopi.
      const g = findEgenBane(lager, id, tiled) ?? gemEgenBane(lager, id, tiled, Date.now());
      if (g) {
        startSide = { side: 'bane', bane: egenNavn(g.id), fra: 'mine' };
        void send(tiled, g.id, false).then(() => banevalg && visBaner());
      }
    }
  }
  void opdaterPortal();
}

// ---------- Baneeditoren (fase 9) ----------

/** En bane til editoren: kladden eller en gemt bane, hvis den kan læses og er lavet i editoren, ellers en ny. */
function editorBane(tiled: string | null): Bane | null {
  const l = tiled ? laesTiled(tiled) : null;
  if (l?.bane && EDITOR_BANETYPER.includes(l.bane.banetype) && katalog.landskaber.has(l.bane.landskab)) return l.bane;
  return null;
}

function nyEditorBane(): Bane {
  return nyBane({ stoerrelse: STOERRELSER.mellem, landskab: 'skoven', banetype: 'vaelt-borgen', froe: (Math.random() * 2 ** 31) >>> 0, titel: tilfaeldigTitel() }, katalog);
}

/** Tre tilfældige figurer som titel på en ny bane (barnet kan skifte dem). */
function tilfaeldigTitel(): string[] {
  const figurer = albumFigurer(katalog);
  return [0, 1, 2].map(() => figurer[Math.floor(Math.random() * figurer.length)]);
}

/** Vis et kort i scenen (editorens bane), og giv scenen, når den er klar. */
function visKort(kort: Verden['kort'], landskab: string): Promise<KortScene> {
  game.registry.set('kort', kort);
  game.registry.set('landskab', katalog.landskabKaede(landskab));
  game.registry.set('landskabFarver', katalog.landskaber.get(landskab)?.farver);
  return new Promise((ok) => {
    game.events.once('aos-ready', () => ok(scene()));
    scene().scene.restart();
  });
}

/**
 * Åbn editoren. `kladde`: fortsæt med kladden (eller en ny bane). `ret`: ret en gemt eller fælles bane; en ændret
 * kladde, der ikke er gemt, gemmes først som en ny bane, så den ikke går tabt. `proev`: tilbage fra PRØV.
 */
function aabnEditor(tiled: string | null, maade: 'kladde' | 'ret' | 'proev'): void {
  banevalg?.remove();
  banevalg = null;
  gemNu();
  spil?.luk();
  spil = null;
  iSpil(null);
  lukEditor();
  const fundet = editorBane(tiled);
  const bane = fundet ?? nyEditorBane();
  // Banen er nu kladden (også en gemt bane, der rettes: den gemmes som en ny bane).
  if (maade === 'ret') {
    const reddet = redKladde(lager, spiller(), Date.now());
    if (reddet) forhaand.delete(egenNavn(reddet.id));
    nyKladde(lager, spiller(), JSON.stringify(skrivTiled(bane)));
  } else if (!fundet) nyKladde(lager, spiller(), JSON.stringify(skrivTiled(bane)));
  const tilStart = () => {
    startSide = { side: 'mine' };
    visBaner();
  };
  editor = new Editor(stage, bane, katalog, {
    visKort,
    tilbage: tilStart,
    proev: (t) => {
      proevBane = t;
      proev();
    },
    gem: (t) => {
      const g = gemEgenBane(lager, spiller(), t, Date.now());
      if (g) {
        forhaand.delete(egenNavn(g.id));
        kladdeGemt(lager, spiller());
      }
      return !!g;
    },
    kladde: (t) => gemKladde(lager, spiller(), t),
  });
  document.body.dataset.editor = '1';
  // I editoren går tilbage-pilen til startskærmen (kladden gemmes først), som editorens egen pil.
  topTilbage(() => {
    editor?.gemKladdeNu();
    tilStart();
  });
}

function lukEditor(): void {
  editor?.luk();
  editor = null;
  delete document.body.dataset.editor;
}

/** PRØV: spil editorens bane. Tilbage fra spillet går til editoren. */
function proev(): void {
  const aaben = proevBane ? aabnBane(proevBane, katalog, { svaerhed: hentFremskridt(lager, spiller()).svaerhed, froe: (Math.random() * 2 ** 31) >>> 0 }) : null;
  if (!aaben?.verden) return void lyd.forkert();
  lukEditor();
  startVerden(PROEV, aaben.verden, { tilbage: () => aabnEditor(proevBane, 'proev'), igen: proev });
}

/** FORTSÆT: indlæs det gemte spil. Er det ødelagt, slettes det. */
function fortsaet(): void {
  const g = hentGemtSpil(lager, spiller());
  const v = g && g.bane in INDBYGGEDE_BANER ? Verden.indlaes(g.spil, katalog) : null;
  if (!g || !v) {
    sletGemtSpil(lager, spiller());
    lyd.forkert();
    visBaner();
    return;
  }
  startVerden(g.bane, v);
}

function startVerden(navn: string, verden: Verden, egne: { tilbage?: () => void; igen?: () => void } = {}): void {
  // Inde i en bane går tilbage-pilen til startskærmen (bane og sværhedsgrad), og spillet gemmes først (visBaner kalder
  // gemNu). Fra PRØV går den til editoren.
  topTilbage(egne.tilbage ?? visBaner);
  banevalg?.remove();
  banevalg = null;
  spil?.luk();
  spil = null;
  iSpil(null);
  game.registry.set('kort', verden.kort);
  game.registry.set('landskab', katalog.landskabKaede(verden.bane.landskab));
  game.registry.set('landskabFarver', katalog.landskaber.get(verden.bane.landskab)?.farver);
  game.events.once('aos-ready', () => {
    const sc = scene();
    void hentGrafik(sc).then(() => {
      // Først: på iPad bliver scenen højere, når topbjælken lægger sig oven på kortet, og menuen måler
      // scenen, når de laves.
      iSpil(navn, verden.bane.landskab);
      spil = new Spil(sc, verden, stage, {
        bane: navn,
        tilBanevalg: egne.tilbage ?? visBaner,
        igen: egne.igen ?? (() => startBane(navn, verden.t.svaerhed)),
        slut: (r) => slut(navn, verden.t.svaerhed, r),
        lavet: (figur) => tilAlbum(lager, spiller(), figur, katalog),
      });
      spil.holdt = menuAaben;
    });
  });
  scene().scene.restart();
}

/**
 * Spillet er i gang (eller ikke). Den fælles top har sin egen stribe over startskærmen og editoren; med
 * `body[data-spil]` ligger den oven på kortet på iPad på langs (style.css). Åbnes spillet
 * fra portalens app, viser iPadOS en browserbjælke i sidens theme-color: under spillet får den græssets farve, så den
 * glider over i kortet. På startskærmen er den spillets mørkegrønne.
 */
function iSpil(navn: string | null, landskab = 'skoven'): void {
  if (navn) document.body.dataset.spil = navn;
  else delete document.body.dataset.spil;
  const farve = navn ? terraenFarve(landskab, 'graes') : '#2f7a22';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', farve);
}

/** Banen er slut: det gemte spil slettes, og en sejr giver stjerner. */
function slut(navn: string, svaerhed: Svaerhed, r: Resultat): void {
  // Kun spillets egne baner har et gemt spil (FORTSÆT). PRØV og børnenes baner må ikke slette det.
  if (navn in INDBYGGEDE_BANER) sletGemtSpil(lager, spiller());
  // Stjerner for spillets baner og børnenes gemte baner, ikke for PRØV i editoren.
  if (r === 'vundet' && navn !== PROEV) gemFremskridt(lager, spiller(), vundet(hentFremskridt(lager, spiller()), navn, svaerhed));
}

/** Gem spillet, der er i gang (til FORTSÆT). Et spil, der er slut, gemmes ikke. */
function gemNu(): void {
  // Kun spillets egne baner kan fortsættes (FORTSÆT starter fra en indbygget bane).
  if (!spil || spil.resultat || spil.v.resultat !== 'igang' || !(spil.bane in INDBYGGEDE_BANER)) return;
  gemSpil(lager, spiller(), { bane: spil.bane, spil: spil.v.gem() });
}
// Spillet gemmes jævnligt, og når iPad'en lægger siden i baggrunden eller lukker den.
window.setInterval(gemNu, 15000);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    gemNu();
    editor?.gemKladdeNu();
  }
});
window.addEventListener('pagehide', () => {
  gemNu();
  editor?.gemKladdeNu();
});

// Først her (når alt herover er klar): flyt gæstens baner, del en bane, der ventede på login, og hent de fælles baner.
void migKlar.then(efterLogin);

game.events.once('aos-ready', () => {
  document.body.dataset.ready = '1';
  if (kunKort) return;
  void venterPaaMig().then(() => {
    const bane = params.get('bane');
    if (params.has('editor')) aabnEditor(hentKladde(lager, spiller()), 'kladde');
    else if (bane && bane in INDBYGGEDE_BANER) startBane(bane, hentFremskridt(lager, spiller()).svaerhed);
    else visBaner();
  });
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
      gemNu: () => void;
      /** De sidste lyde og ord (`tale:<ord>`), der er spillet, nyeste sidst. */
      lyde: () => string[];
      /** Editorens bane, eller null, når editoren ikke er åben. */
      editor: () => { n: number; landskab: string; banetype: string; titel: string[]; ting: Bane['ting']; ok: boolean; kanFortryde: boolean; terraen: Record<string, number> } | null;
      /** Terrænet på et tern i editorens bane. */
      editorTern: (kol: number, raek: number) => string | null;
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
    holdt: spil.holdt,
    byg: spil.bygNu(),
    fart: spil.fart,
    ressourcer: { ...v.ressourcer(0) },
    valgt: [...spil.styring.valgt],
    valgtBygning: spil.styring.valgtBygning,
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
  // Til browsertestene: gem spillet med det samme (ellers hvert 15. sekund).
  gemNu,
  lyde: () => [...lydspiller.log],
  editor: () => {
    if (!editor) return null;
    const b = editor.model.bane;
    return {
      n: b.kort.stoerrelse,
      landskab: b.landskab,
      banetype: b.banetype,
      titel: [...(b.titel ?? [])],
      ting: b.ting.map((t) => ({ ...t })),
      ok: editor.model.status().ok,
      kanFortryde: editor.model.kanFortryde,
      terraen: b.kort.optael(),
    };
  },
  editorTern: (k, r) => (editor && editor.model.bane.kort.indenfor(k, r) ? editor.model.bane.kort.hent(k, r) : null),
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
