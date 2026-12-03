/**
 * Fælles baner i portalen (fase 10): børnenes baner fra editoren deles gennem portalens indholdslager
 * (`/api/v1/indhold`, type "bane"). Martin godkender dem i portalen, og så kan alle spille dem.
 *
 * - `data` er `{ version: 1, tiled: <banens Tiled-JSON> }`. Portalen forstår den ikke; spillet tjekker enhver bane,
 *   før den startes, og nægter at starte en ødelagt (ingen servervalidering, Martins afgørelse 30/11).
 * - Titlen dannes af de figurer, barnet har valgt (ingen fri tekst). Martin ser den i portalens godkendelseskø.
 * - Hvilke af barnets baner på denne iPad, der er delt, huskes pr. profil (lokalt id -> portalens id).
 * - Trykker et barn uden login på DEL, huskes banen, mens portalen logger ind, og den deles, når barnet kommer tilbage.
 *
 * Ingen Phaser og intet DOM her.
 */
import { load, save, storageKey, type KeyValueStore, PRAEFIKS } from './profil';
import { MAKS_TITEL } from './bane';

export const BANE_TYPE = 'bane';
export const DATA_VERSION = 1;

export type DeltStatus = 'venter' | 'godkendt' | 'afvist';

/** En bane i portalen, som spillet bruger den (et udsnit af portalens `Indhold`, tjekket). */
export interface PortalBane {
  id: string;
  status: DeltStatus;
  /** Lavet af den, der spiller nu. */
  mine: boolean;
  /** Skaberens figur (emoji fra portalen), eller null. */
  skaber: string | null;
  /** Figurerne i titlen (spillets navne). */
  titel: string[];
  /** Forhåndsbilledet i portalen, eller null. */
  billede: string | null;
}

const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STATUS: Record<string, DeltStatus> = { pending: 'venter', approved: 'godkendt', rejected: 'afvist', hidden: 'afvist' };

/** Navnet, en delt bane har i spillet og i fremskridtet (stjerner). */
export const deltNavn = (id: string): string => `delt-${id.toLowerCase()}`;
export const erDeltNavn = (navn: string): boolean => navn.startsWith('delt-') && GUID.test(navn.slice(5));

/** En figurs navn på dansk (til titlen, som Martin læser i portalen): "enhjoerning" -> "Enhjørning". */
export function danskNavn(navn: string): string {
  if (navn === 'trex') return 'T-rex';
  const d = navn.replace(/aa/g, 'å').replace(/ae/g, 'æ').replace(/oe/g, 'ø');
  return d.charAt(0).toUpperCase() + d.slice(1);
}

/** Banens titel i portalen ud fra titlens figurer, fx "Enhjørning, Ridder, T-rex". Højst 60 tegn. */
export function portalTitel(titel: readonly string[] | undefined): string {
  const t = (titel ?? []).slice(0, MAKS_TITEL).map(danskNavn).join(', ').slice(0, 60).trim();
  return t || 'Bane';
}

/** Titlens figurer igen ud fra portalens titel. Kun kendte figurer kommer med. */
export function titelFigurer(titel: unknown, figurer: Iterable<string>): string[] {
  if (typeof titel !== 'string') return [];
  const navne = new Map([...figurer].map((f) => [danskNavn(f), f]));
  return titel
    .split(',')
    .map((s) => navne.get(s.trim()))
    .filter((f): f is string => !!f)
    .slice(0, MAKS_TITEL);
}

/** Det, der sendes til portalen som `data`. */
export function pakBane(tiled: string): { version: number; tiled: unknown } {
  return { version: DATA_VERSION, tiled: JSON.parse(tiled) };
}

/** Banens Tiled-JSON (som tekst) fra portalens `data`, eller null. Banen selv tjekkes først, når den åbnes. */
export function udpakBane(data: unknown): string | null {
  if (typeof data !== 'object' || data === null) return null;
  const d = data as { version?: unknown; tiled?: unknown };
  if (d.version !== DATA_VERSION || typeof d.tiled !== 'object' || d.tiled === null) return null;
  return JSON.stringify(d.tiled);
}

/**
 * Portalens liste (`items`) som baner. Alt fra portalen tjekkes: forkerte poster springes over, og billeder må kun
 * komme fra portalen selv.
 */
/** Er adressen portalens egen? Enten en sti fra roden (/api/...) eller en fuld adresse på portalen. */
const fraPortalen = (adresse: string, portal: string): boolean => /^\/[^/\\]/.test(adresse) || adresse.startsWith(portal + '/');

export function laesPortalListe(items: unknown, portal: string, figurer: Iterable<string>): PortalBane[] {
  if (!Array.isArray(items)) return [];
  const navne = [...figurer];
  const ud: PortalBane[] = [];
  for (const x of items) {
    if (typeof x !== 'object' || x === null) continue;
    const i = x as Record<string, unknown>;
    if (typeof i.id !== 'string' || !GUID.test(i.id) || i.type !== BANE_TYPE || typeof i.status !== 'string') continue;
    const status = STATUS[i.status];
    if (!status) continue;
    const c = i.creator as { avatarEmoji?: unknown } | null | undefined;
    const emoji = c && typeof c.avatarEmoji === 'string' && c.avatarEmoji.length <= 16 ? c.avatarEmoji : null;
    const billede = typeof i.previewUrl === 'string' && fraPortalen(i.previewUrl, portal) ? i.previewUrl : null;
    ud.push({ id: i.id.toLowerCase(), status, mine: i.mine === true, skaber: emoji, titel: titelFigurer(i.title, navne), billede });
  }
  return ud;
}

// ---------- Hvilke af barnets baner er delt (pr. profil) ----------

const DELTE = 'delte-baner';

/** Barnets delte baner: lokalt id -> portalens id. */
export function hentDelte(store: KeyValueStore, spiller: string | null | undefined): Record<string, string> {
  const raa = load<unknown>(store, storageKey(spiller, DELTE), {});
  if (typeof raa !== 'object' || raa === null || Array.isArray(raa)) return {};
  const ud: Record<string, string> = {};
  for (const [k, v] of Object.entries(raa)) if (typeof v === 'string' && GUID.test(v)) ud[k] = v.toLowerCase();
  return ud;
}

export function gemDelt(store: KeyValueStore, spiller: string | null | undefined, lokal: string, portalId: string): boolean {
  return save(store, storageKey(spiller, DELTE), { ...hentDelte(store, spiller), [lokal]: portalId.toLowerCase() });
}

/** Status for en af barnets baner: delt og hvordan det står til, eller null (ikke delt, eller væk i portalen). */
export function lokalStatus(delte: Record<string, string>, lokal: string, portal: readonly PortalBane[]): DeltStatus | null {
  const id = delte[lokal];
  return (id && portal.find((p) => p.id === id)?.status) || null;
}

// ---------- Del efter login ----------

/** Fælles for enheden (ikke pr. profil): barnet er ikke logget ind endnu, når banen huskes. */
const EFTER_LOGIN = `${PRAEFIKS}:del-efter-login`;
/** Kommer barnet ikke tilbage fra login inden for et kvarter, glemmes banen (den ligger stadig på iPad'en). */
const EFTER_LOGIN_MS = 15 * 60 * 1000;

export function saetDelEfterLogin(store: KeyValueStore, tiled: string, nu: number): boolean {
  return save(store, EFTER_LOGIN, { tiled, tid: nu });
}

/** Banen, der skal deles efter login (den glemmes samtidig, så den kun deles én gang). */
export function tagDelEfterLogin(store: KeyValueStore, nu: number): string | null {
  const v = load<unknown>(store, EFTER_LOGIN, null);
  try {
    store.removeItem(EFTER_LOGIN);
  } catch {
    // spærret lager
  }
  if (typeof v !== 'object' || v === null) return null;
  const { tiled, tid } = v as { tiled?: unknown; tid?: unknown };
  if (typeof tiled !== 'string' || typeof tid !== 'number' || nu - tid > EFTER_LOGIN_MS || tid > nu + 60_000) return null;
  return tiled;
}
