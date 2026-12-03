import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { aabnMenu, BASE_URL, launch, open, screenshot } from './helpers.mjs';
import { falskPortal } from './falsk-portal.mjs';

/**
 * Spillet ligger på portalens domæne under /spil/aos/ (docs/spil-regler.md i stjaerspil/mini-games).
 * Egne filer hentes relativt (altså under stien), og kun portalen hentes med sti fra roden.
 * Værten startes med PathBase=/spil/aos, og portalen er den falske fra falsk-portal.mjs.
 */
const STI = '/spil/aos/';
const PORTALEN = /^\/(sdk\/stjaer\.js$|api\/v1\/)/;
/** Den fælles top fra mini-games på portalens domæne. */
const FAELLES = /^\/spil\/shared\/stjaer-top\.(js|css)$/;

let browser;
before(async () => (browser = await launch()));
after(async () => browser?.close());

/** Åbn spillet og saml alt, der hentes, og alt, der fejler. */
async function aabn(size, sti) {
  const portal = falskPortal();
  const hentet = [];
  const fremmed = [];
  const fejlet = [];
  const egen = (r) => r.url().startsWith(BASE_URL);
  const s = await open(browser, size, sti, async (context) => {
    await portal.installer(context);
    context.on('request', (r) => {
      if (egen(r)) hentet.push(new URL(r.url()).pathname);
      else if (/^https?:/.test(r.url())) fremmed.push(r.url());
    });
    context.on('response', (r) => egen(r) && r.status() >= 400 && fejlet.push(`${r.status()} ${r.url()}`));
    context.on('requestfailed', (r) => egen(r) && fejlet.push(`fejl ${r.url()}`));
  });
  return { ...s, portal, hentet, fremmed, fejlet };
}

const billederErHentet = (page) =>
  page.evaluate(() => [...document.images].filter((i) => !(i.complete && i.naturalWidth > 0)).map((i) => i.getAttribute('src')));

function tjekHentet({ hentet, fremmed, fejlet }) {
  assert.deepEqual(fejlet, [], 'intet fejler');
  assert.deepEqual(fremmed, [], 'intet hentes fra andre domæner eller subdomæner');
  assert.deepEqual(hentet.filter((p) => !p.startsWith(STI) && !PORTALEN.test(p) && !FAELLES.test(p)), [], 'egne filer hentes under stien, kun portalen fra roden og den fælles top fra /spil/shared/');
}

describe('spillet under /spil/aos/ på portalens domæne', () => {
  it('startskærmen henter egne filer under stien og portalen fra roden', async () => {
    const s = await aabn('ipad', STI);
    const { context, page, errors, hentet, portal } = s;
    try {
      await page.waitForSelector('.start [data-knap="album"]', { timeout: 30000 });
      await page.waitForSelector('.st-top[data-klar]', { timeout: 15000 });
      await page.waitForLoadState('load');
      assert.deepEqual(await billederErHentet(page), [], 'alle billeder på startskærmen er hentet');
      tjekHentet(s);
      for (const fil of ['shared/stjaer-lyd.js', 'shared/stjaer-ui.css']) {
        assert.ok(hentet.includes(STI + fil), `${fil} hentes under stien`);
      }
      // Den fælles top hentes fra /spil/shared/ (mini-games), ikke fra spillets egen mappe.
      for (const fil of ['stjaer-top.js', 'stjaer-top.css']) {
        assert.ok(hentet.includes('/spil/shared/' + fil), `${fil} hentes fra /spil/shared/`);
        assert.ok(!hentet.includes(STI + 'shared/' + fil), `${fil} hentes ikke fra spillets egen mappe`);
      }
      assert.ok(hentet.some((p) => p.startsWith(STI + 'ikoner/')), 'ikonerne hentes under stien');
      assert.ok(hentet.some((p) => p.startsWith(STI + 'assets/')), 'spillets kode hentes under stien');
      assert.ok(hentet.includes('/sdk/stjaer.js'), 'portalens hjælper hentes fra roden');

      // Portalen kender spillet på stien, og hjem-knappen går til kortet på samme domæne.
      assert.equal(await page.evaluate(() => window.Stjaer.spil), 'aos');
      assert.ok(portal.kald.includes('GET /api/v1/mig'));
      assert.deepEqual([...new Set(portal.spilnavne)], ['aos']);
      assert.equal(await page.locator('.st-top [data-testid="home"]').getAttribute('href'), '/');

      // Intet eget manifest og ingen service worker: portalens gælder hele domænet.
      assert.equal(await page.locator('link[rel="manifest"]').count(), 0);
      await screenshot(page, 'sti-start-ipad');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });

  it('en bane kan spilles, og alt i localStorage har præfikset stjaer:aos:', async () => {
    const s = await aabn('ipad', `${STI}?bane=skoven-sandkasse`);
    const { context, page, errors } = s;
    try {
      await page.waitForSelector('body[data-spil="skoven-sandkasse"]', { timeout: 30000 });
      await page.waitForSelector('[data-knap="pause"]', { timeout: 15000 });
      assert.deepEqual(await billederErHentet(page), [], 'alle billeder i spillet er hentet');
      tjekHentet(s);
      // Slå musikken fra, så spillet gemmer noget, og se på nøglerne.
      await page.evaluate(() => window.StjaerLyd.sluk(true));
      await aabnMenu(page);
      await page.locator('.st-panel [data-testid="punkt-musik"]').tap();
      const noegler = await page.evaluate(() => Object.keys(localStorage));
      assert.ok(noegler.includes('stjaer:lyd-slukket'), 'den fælles nøgle for lyd');
      assert.deepEqual(noegler.filter((n) => n !== 'stjaer:lyd-slukket' && !n.startsWith('stjaer:aos:')), [], `kun egne nøgler: ${noegler}`);
      await screenshot(page, 'sti-bane-ipad');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });

  it('stien uden skråstreg ender i mappen', async () => {
    const { context, page } = await aabn('ipad', STI.slice(0, -1));
    try {
      assert.equal(new URL(page.url()).pathname, STI);
      await page.waitForSelector('.start [data-knap="album"]', { timeout: 30000 });
    } finally {
      await context.close();
    }
  });
});
