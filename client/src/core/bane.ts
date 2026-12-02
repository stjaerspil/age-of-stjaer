/**
 * Baner i Tiled-format (JSON): https://doc.mapeditor.org/en/stable/reference/json-map-format/
 * De indbyggede baner kan tegnes i Tiled, og børnenes editor gemmer i samme format.
 *
 * Sådan ser en bane ud:
 * - Kortet er kvadratisk (width = height) og isometrisk (eller ortogonalt, det virker også).
 * - Et tile-lag "terraen" med et tal pr. tern. Tallet slås op i et indlejret tilesæt, hvor hvert tile har
 *   egenskaben "terraen" med navnet (graes, skov, ...). Terrænet findes altså ved navn, ikke ved nummer.
 * - Et objektlag "ting" med bygninger. Objektets type (eller class) er tingens navn, fx "borg", og egenskaben
 *   "hold" er 0 for spilleren og 1 eller 2 for fjenden. Objektets øverste venstre hjørne er tingens første tern.
 * - Kortets egenskaber: "banetype" (fx "vaelt-borgen"), "landskab" (fx "skoven") og eventuelt tal som
 *   "boelger", "trae", "guld" og "arbejdere".
 *
 * Ingen Phaser og intet DOM her.
 */
import { Kort, TERRAEN, type Terraen } from './kort';
import type { Hold } from './indhold';

/** Den største bane i tegn (portalen tillader 1 MB data). */
export const MAKS_BANE_TEGN = 1_000_000;
export const MIN_BANE = 16;
export const MAKS_BANE = 128;
/** Flest ting (bygninger) i en bane. */
export const MAKS_TING = 2000;

export interface BaneTing {
  navn: string;
  hold: Hold;
  kol: number;
  raek: number;
}

export interface Bane {
  kort: Kort;
  banetype: string;
  landskab: string;
  ting: BaneTing[];
  /** Tal fra kortets egenskaber, fx boelger. */
  tal: Record<string, number>;
  /**
   * Banens titel: navnene på op til tre billeder (fx figurer), som barnet har valgt i editoren. Ingen fri tekst
   * (Martins afgørelse 30/11): spillet viser billederne. Egenskaben "titel" i Tiled, adskilt med komma.
   */
  titel?: string[];
}

/** Højst så mange billeder i en titel, og hvordan et navn i titlen må se ud. */
export const MAKS_TITEL = 3;
const TITEL_NAVN = /^[a-z0-9-]{1,32}$/;

/** Læs titlen fra Tiled-egenskaben. Ukendte eller forkerte navne springes over (titlen er kun pynt). */
export function laesTitel(x: unknown): string[] {
  if (typeof x !== 'string') return [];
  return x
    .split(',')
    .filter((n) => TITEL_NAVN.test(n))
    .slice(0, MAKS_TITEL);
}

/**
 * Hvorfor en bane ikke kan spilles. Koden er til editoren, som viser et billede (børnene kan ikke læse),
 * og kol/raek peger på stedet, når der er et.
 */
export type FejlKode =
  | 'ikke-json'
  | 'for-stor'
  | 'forkert-format'
  | 'forkert-stoerrelse'
  | 'ukendt-terraen'
  | 'ukendt-ting'
  | 'ukendt-banetype'
  | 'ukendt-landskab'
  | 'terraen-passer-ikke'
  | 'ingen-borg'
  | 'flere-borge'
  | 'ingen-fjende'
  | 'fjende-kan-ikke-naa'
  | 'intet-trae'
  | 'intet-guld'
  | 'uden-for-kortet'
  | 'ulovligt-tern'
  | 'oven-i-hinanden'
  | 'forkert-hold'
  | 'ingen-plads-ved-borgen';

export interface Fejl {
  kode: FejlKode;
  kol?: number;
  raek?: number;
  ting?: string;
}

type Laest = { bane: Bane; fejl?: undefined } | { bane?: undefined; fejl: Fejl[] };

const erObjekt = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const heltal = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x);

interface TiledEgenskab {
  name: string;
  value: unknown;
}

function egenskaber(x: unknown): Map<string, unknown> {
  const m = new Map<string, unknown>();
  if (!Array.isArray(x)) return m;
  for (const e of x as TiledEgenskab[]) if (erObjekt(e) && typeof e.name === 'string') m.set(e.name, e.value);
  return m;
}

/** Læs en bane fra Tiled-JSON (tekst eller allerede læst). Tjekker kun formatet. Brug validerBane bagefter. */
export function laesTiled(input: unknown): Laest {
  let json = input;
  if (typeof input === 'string') {
    if (input.length > MAKS_BANE_TEGN) return { fejl: [{ kode: 'for-stor' }] };
    try {
      json = JSON.parse(input);
    } catch {
      return { fejl: [{ kode: 'ikke-json' }] };
    }
  }
  const format = (): Laest => ({ fejl: [{ kode: 'forkert-format' }] });
  if (!erObjekt(json) || !Array.isArray(json.layers) || !Array.isArray(json.tilesets)) return format();
  const { width, height, tilewidth, tileheight } = json;
  if (!heltal(width) || !heltal(height) || width !== height || width < MIN_BANE || width > MAKS_BANE) {
    return { fejl: [{ kode: 'forkert-stoerrelse' }] };
  }
  if (!heltal(tilewidth) || !heltal(tileheight) || tilewidth <= 0 || tileheight <= 0) return format();
  const n = width;

  // Tilesæt: tal -> terræn ved navn.
  const gidTilTerraen = new Map<number, Terraen>();
  for (const ts of json.tilesets) {
    if (!erObjekt(ts) || !heltal(ts.firstgid) || !Array.isArray(ts.tiles)) continue;
    for (const tile of ts.tiles) {
      if (!erObjekt(tile) || !heltal(tile.id)) continue;
      const navn = egenskaber(tile.properties).get('terraen') ?? tile.type ?? tile.class;
      if (typeof navn !== 'string') continue;
      if (!(TERRAEN as readonly string[]).includes(navn)) return { fejl: [{ kode: 'ukendt-terraen', ting: navn }] };
      gidTilTerraen.set(ts.firstgid + tile.id, navn as Terraen);
    }
  }

  const lag = json.layers.filter(erObjekt);
  const terraenLag = lag.find((l) => l.type === 'tilelayer' && l.name === 'terraen') ?? lag.find((l) => l.type === 'tilelayer');
  if (!terraenLag || !Array.isArray(terraenLag.data) || terraenLag.data.length !== n * n) return format();

  const kort = new Kort(n);
  for (let i = 0; i < n * n; i++) {
    const raa = terraenLag.data[i];
    if (!heltal(raa) || raa < 0 || raa > 0xffffffff) return format();
    const gid = raa & 0x1fffffff; // Tiled gemmer spejlinger i de øverste bit.
    if (gid === 0) continue; // tomt tern er græs
    const t = gidTilTerraen.get(gid);
    if (!t) return { fejl: [{ kode: 'ukendt-terraen', kol: i % n, raek: Math.floor(i / n) }] };
    kort.saet(i % n, Math.floor(i / n), t);
  }

  // Ting. I et isometrisk kort måler Tiled objekternes x og y i tileheight for begge akser.
  const enhedX = json.orientation === 'isometric' ? tileheight : tilewidth;
  const enhedY = tileheight;
  const ting: BaneTing[] = [];
  for (const l of lag) {
    if (l.type !== 'objectgroup' || !Array.isArray(l.objects)) continue;
    for (const o of l.objects) {
      if (!erObjekt(o) || ting.length >= MAKS_TING) return format();
      const navn = typeof o.type === 'string' && o.type ? o.type : o.class;
      const e = egenskaber(o.properties);
      const hold = e.get('hold') ?? 0;
      if (typeof navn !== 'string' || !navn || typeof o.x !== 'number' || typeof o.y !== 'number') return format();
      if (hold !== 0 && hold !== 1 && hold !== 2) return { fejl: [{ kode: 'forkert-hold', ting: navn }] };
      ting.push({ navn, hold, kol: Math.floor(o.x / enhedX + 1e-6), raek: Math.floor(o.y / enhedY + 1e-6) });
    }
  }

  const ke = egenskaber(json.properties);
  const banetype = ke.get('banetype');
  const landskab = ke.get('landskab');
  if (typeof banetype !== 'string' || typeof landskab !== 'string') return format();
  const tal: Record<string, number> = {};
  for (const [k, v] of ke) if (typeof v === 'number' && Number.isFinite(v)) tal[k] = v;
  const titel = laesTitel(ke.get('titel'));
  return { bane: { kort, banetype, landskab, ting, tal, ...(titel.length > 0 ? { titel } : {}) } };
}

/** Skriv en bane som isometrisk Tiled-JSON (64 x 32 pixel pr. tern, som spillet tegner). */
export function skrivTiled(bane: Bane): object {
  const n = bane.kort.stoerrelse;
  const data: number[] = [];
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) data.push(TERRAEN.indexOf(bane.kort.hent(k, r)) + 1);
  const objekter = bane.ting.map((t, i) => ({
    id: i + 1,
    name: '',
    type: t.navn,
    x: t.kol * 32,
    y: t.raek * 32,
    width: 0,
    height: 0,
    rotation: 0,
    visible: true,
    point: true,
    properties: [{ name: 'hold', type: 'int', value: t.hold }],
  }));
  const egne = [
    { name: 'banetype', type: 'string', value: bane.banetype },
    { name: 'landskab', type: 'string', value: bane.landskab },
    ...(bane.titel?.length ? [{ name: 'titel', type: 'string', value: laesTitel(bane.titel.join(',')).join(',') }] : []),
    ...Object.entries(bane.tal).map(([name, value]) => ({ name, type: Number.isInteger(value) ? 'int' : 'float', value })),
  ];
  return {
    type: 'map',
    version: '1.10',
    orientation: 'isometric',
    renderorder: 'right-down',
    infinite: false,
    width: n,
    height: n,
    tilewidth: 64,
    tileheight: 32,
    nextlayerid: 3,
    nextobjectid: objekter.length + 1,
    properties: egne,
    tilesets: [
      {
        firstgid: 1,
        name: 'terraen',
        tilewidth: 64,
        tileheight: 32,
        tilecount: TERRAEN.length,
        columns: TERRAEN.length,
        margin: 0,
        spacing: 0,
        image: 'terraen.png',
        imagewidth: 64 * TERRAEN.length,
        imageheight: 32,
        tiles: TERRAEN.map((t, id) => ({ id, properties: [{ name: 'terraen', type: 'string', value: t }] })),
      },
    ],
    layers: [
      { id: 1, name: 'terraen', type: 'tilelayer', width: n, height: n, x: 0, y: 0, opacity: 1, visible: true, data },
      { id: 2, name: 'ting', type: 'objectgroup', draworder: 'topdown', x: 0, y: 0, opacity: 1, visible: true, objects: objekter },
    ],
  };
}
