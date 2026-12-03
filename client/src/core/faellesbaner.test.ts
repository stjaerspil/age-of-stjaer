import { describe, expect, it } from 'vitest';
import {
  danskNavn,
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
  titelFigurer,
  udpakBane,
} from './faellesbaner';
import { memoryStore } from './profil';

const PORTAL = 'https://stjaerspillet.dk';
const ID = '0193f0d2-9a44-7b10-8c3e-52a1d0f7e6b9';
const FIGURER = ['enhjoerning', 'ridder', 'trex', 'kaempetrold', 'oern', 'flyveoegle'];

const indhold = (over: Record<string, unknown> = {}) => ({
  id: ID,
  type: 'bane',
  title: 'Enhjørning, Ridder, T-rex',
  status: 'approved',
  mine: false,
  creator: { avatar: 'fox', avatarEmoji: '🦊', name: null },
  previewUrl: `${PORTAL}/api/v1/indhold/${ID}/billede`,
  data: null,
  ...over,
});

describe('fælles baner i portalen', () => {
  it('danner titlen af figurerne på dansk, højst 60 tegn', () => {
    expect(danskNavn('enhjoerning')).toBe('Enhjørning');
    expect(danskNavn('kaempetrold')).toBe('Kæmpetrold');
    expect(danskNavn('oern')).toBe('Ørn');
    expect(danskNavn('trex')).toBe('T-rex');
    expect(portalTitel(['enhjoerning', 'ridder', 'trex'])).toBe('Enhjørning, Ridder, T-rex');
    expect(portalTitel([])).toBe('Bane');
    expect(portalTitel(undefined)).toBe('Bane');
    expect(portalTitel(['a'.repeat(80)]).length).toBeLessThanOrEqual(60);
  });

  it('finder titlens figurer igen, og kun kendte figurer', () => {
    expect(titelFigurer('Enhjørning, Ridder, T-rex', FIGURER)).toEqual(['enhjoerning', 'ridder', 'trex']);
    expect(titelFigurer('Flyveøgle, Hej mor, Ørn', FIGURER)).toEqual(['flyveoegle', 'oern']);
    expect(titelFigurer(42, FIGURER)).toEqual([]);
  });

  it('pakker banen med version og pakker den ud igen', () => {
    const tiled = JSON.stringify({ width: 24, layers: [] });
    const data = pakBane(tiled);
    expect(data.version).toBe(1);
    expect(udpakBane(JSON.parse(JSON.stringify(data)))).toBe(tiled);
    expect(udpakBane({ version: 2, tiled: {} })).toBeNull();
    expect(udpakBane({ version: 1, tiled: 'x' })).toBeNull();
    expect(udpakBane(null)).toBeNull();
  });

  it('læser portalens liste og springer forkerte poster over', () => {
    const liste = laesPortalListe(
      [
        indhold(),
        indhold({ id: 'ikke-et-id' }),
        indhold({ type: 'andet' }),
        indhold({ status: 'ukendt' }),
        indhold({ id: ID.replace('0193', '0194'), status: 'pending', mine: true, creator: null, previewUrl: 'https://ond.dk/x.png' }),
        null,
        'x',
      ],
      PORTAL,
      FIGURER,
    );
    expect(liste).toEqual([
      { id: ID, status: 'godkendt', mine: false, skaber: '🦊', titel: ['enhjoerning', 'ridder', 'trex'], billede: `${PORTAL}/api/v1/indhold/${ID}/billede` },
      { id: ID.replace('0193', '0194'), status: 'venter', mine: true, skaber: null, titel: ['enhjoerning', 'ridder', 'trex'], billede: null },
    ]);
    expect(laesPortalListe({ items: [] }, PORTAL, FIGURER)).toEqual([]);
    // Portalen ligger på samme domæne: en sti fra roden er også portalens egen, men ikke //andet.dk/x.
    expect(laesPortalListe([indhold({ previewUrl: `/api/v1/indhold/${ID}/billede` })], PORTAL, FIGURER)[0].billede).toBe(`/api/v1/indhold/${ID}/billede`);
    expect(laesPortalListe([indhold({ previewUrl: '//ond.dk/x.png' })], PORTAL, FIGURER)[0].billede).toBeNull();
    expect(laesPortalListe([indhold({ status: 'rejected' }), indhold({ status: 'hidden' })], PORTAL, FIGURER).map((b) => b.status)).toEqual(['afvist', 'afvist']);
  });

  it('navngiver delte baner, så de ikke blandes med andre', () => {
    expect(deltNavn(ID.toUpperCase())).toBe(`delt-${ID}`);
    expect(erDeltNavn(`delt-${ID}`)).toBe(true);
    expect(erDeltNavn('delt-x')).toBe(false);
    expect(erDeltNavn('egen-abc')).toBe(false);
  });

  it('husker, hvilke af barnets baner der er delt, pr. profil', () => {
    const s = memoryStore();
    gemDelt(s, 'abc-123', 'lokal1', ID.toUpperCase());
    expect(hentDelte(s, 'abc-123')).toEqual({ lokal1: ID });
    expect(hentDelte(s, null)).toEqual({});
    const portal = laesPortalListe([indhold({ status: 'pending' })], PORTAL, FIGURER);
    expect(lokalStatus(hentDelte(s, 'abc-123'), 'lokal1', portal)).toBe('venter');
    expect(lokalStatus(hentDelte(s, 'abc-123'), 'lokal2', portal)).toBeNull();
    expect(lokalStatus(hentDelte(s, 'abc-123'), 'lokal1', [])).toBeNull();
  });

  it('husker en bane til efter login, én gang og højst et kvarter', () => {
    const s = memoryStore();
    saetDelEfterLogin(s, '{"a":1}', 1000);
    expect(tagDelEfterLogin(s, 2000)).toBe('{"a":1}');
    expect(tagDelEfterLogin(s, 2000)).toBeNull();
    saetDelEfterLogin(s, '{"a":1}', 1000);
    expect(tagDelEfterLogin(s, 1000 + 2 * 60 * 60 * 1000)).toBeNull();
    s.setItem('stjaer:aos:del-efter-login', 'ødelagt');
    expect(tagDelEfterLogin(s, 1)).toBeNull();
  });
});
