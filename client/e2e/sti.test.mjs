import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { BASE_URL, launch, open, screenshot } from './helpers.mjs';

/**
 * Spillet skal virke både i roden af eget subdomæne og under en sti på portalens domæne
 * (https://stjaerspillet.dk/spil/aos/). Her prøves stien: alt, spillet henter hos sig selv, skal ligge under den.
 */
const STI = '/spil/aos/';

let browser;
before(async () => (browser = await launch()));
after(async () => browser?.close());

/** Åbn spillet og saml alt, der hentes fra værten, og alt, der fejler. */
async function aabn(size, sti) {
  const hentet = [];
  const fejlet = [];
  const s = await open(browser, size, sti, async (context) => {
    context.on('request', (r) => r.url().startsWith(BASE_URL) && hentet.push(new URL(r.url()).pathname));
    context.on('response', (r) => r.url().startsWith(BASE_URL) && r.status() >= 400 && fejlet.push(`${r.status()} ${r.url()}`));
    context.on('requestfailed', (r) => r.url().startsWith(BASE_URL) && fejlet.push(`fejl ${r.url()}`));
  });
  return { ...s, hentet, fejlet };
}

const billederErHentet = (page) =>
  page.evaluate(() => [...document.images].filter((i) => !(i.complete && i.naturalWidth > 0)).map((i) => i.getAttribute('src')));

describe('spillet under en sti på portalens domæne', () => {
  it('startskærmen henter alt under stien og viser sine ikoner', async () => {
    const { context, page, errors, hentet, fejlet } = await aabn('ipad', STI);
    try {
      await page.waitForSelector('.start [data-knap="album"]', { timeout: 30000 });
      await page.waitForLoadState('load');
      assert.deepEqual(await billederErHentet(page), [], 'alle billeder på startskærmen er hentet');
      assert.deepEqual(fejlet, [], 'intet fejler');
      assert.deepEqual(hentet.filter((p) => !p.startsWith(STI)), [], 'intet hentes uden for stien');
      for (const fil of ['shared/stjaer-ui.js', 'shared/stjaer-lyd.js', 'shared/stjaer-ui.css']) {
        assert.ok(hentet.includes(STI + fil), `${fil} hentes under stien`);
      }
      assert.ok(hentet.some((p) => p.startsWith(STI + 'ikoner/')), 'ikonerne hentes under stien');
      assert.ok(hentet.some((p) => p.startsWith(STI + 'assets/')), 'spillets kode hentes under stien');
      await screenshot(page, 'sti-start-ipad');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });

  it('en bane kan startes, og hjemmeskærmens manifest peger på stien', async () => {
    const { context, page, errors, hentet, fejlet } = await aabn('ipad', `${STI}?bane=skoven-sandkasse`);
    try {
      await page.waitForSelector('body[data-spil="skoven-sandkasse"]', { timeout: 30000 });
      await page.waitForSelector('[data-knap="pause"]', { timeout: 15000 });
      assert.deepEqual(await billederErHentet(page), [], 'alle billeder i spillet er hentet');
      assert.deepEqual(fejlet, [], 'intet fejler');
      assert.deepEqual(hentet.filter((p) => !p.startsWith(STI)), [], 'intet hentes uden for stien');

      const manifestUrl = await page.evaluate(() => document.querySelector('link[rel="manifest"]').href);
      assert.equal(new URL(manifestUrl).pathname, `${STI}manifest.webmanifest`);
      const manifest = await (await page.request.get(manifestUrl)).json();
      const fra = (adresse) => new URL(adresse, manifestUrl).pathname;
      assert.equal(fra(manifest.start_url), STI, 'start_url er mappen');
      assert.equal(fra(manifest.scope), STI, 'scope er mappen');
      for (const i of manifest.icons) {
        assert.ok(fra(i.src).startsWith(STI), `ikonet ${i.src} ligger under stien`);
        assert.equal((await page.request.get(new URL(i.src, manifestUrl).href)).status(), 200, i.src);
      }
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

  it('i roden af subdomænet peger manifestet på roden', async () => {
    const { context, page, fejlet } = await aabn('ipad', '/');
    try {
      await page.waitForSelector('.start [data-knap="album"]', { timeout: 30000 });
      const manifestUrl = await page.evaluate(() => document.querySelector('link[rel="manifest"]').href);
      assert.equal(new URL(manifestUrl).pathname, '/manifest.webmanifest');
      const manifest = await (await page.request.get(manifestUrl)).json();
      assert.equal(new URL(manifest.scope, manifestUrl).pathname, '/');
      assert.equal(new URL(manifest.start_url, manifestUrl).pathname, '/');
      assert.deepEqual(await billederErHentet(page), []);
      assert.deepEqual(fejlet, []);
    } finally {
      await context.close();
    }
  });
});
