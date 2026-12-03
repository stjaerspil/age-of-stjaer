import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { aabnMenu, launch, lukMenu, open, screenshot } from './helpers.mjs';

let browser;
const MUSIK = '.st-panel [data-testid="punkt-musik"]';
const LYD = '.st-panel [data-testid="sound"]';

/** Et tryk nederst på skærmen, hvor der ikke er knapper (iPad giver først lyd efter et tryk). */
async function tryk(page) {
  const s = page.viewportSize();
  await page.touchscreen.tap(s.width / 2, s.height - 6);
}
before(async () => (browser = await launch()));
after(async () => browser?.close());

describe('musikken', () => {
  for (const size of ['ipad', 'telefon']) {
    it(`starter efter et tryk og kan slås fra med sit eget punkt i menuen, som huskes (${size})`, async () => {
      const { context, page, errors } = await open(browser, size, '/');
      try {
        await page.waitForSelector('body[data-ready="1"]', { timeout: 15000 });
        await page.waitForSelector('.st-top[data-klar]', { timeout: 10000 });
        // Musikken er et punkt i burgermenuen, lige under lyden. Der er ingen musikknap i toppen.
        assert.equal(await page.locator('.st-top > a, .st-top > details > summary').count(), 2, 'kun tilbage og menu i toppen');
        await aabnMenu(page);
        const knap = page.locator(MUSIK);
        assert.equal(await knap.getAttribute('aria-pressed'), 'true');
        const boks = await knap.boundingBox();
        assert.ok(boks && boks.width >= 60 && boks.height >= 60, `punktet er stort nok til en finger: ${JSON.stringify(boks)}`);
        const lyd = await page.locator(LYD).boundingBox();
        assert.ok(lyd && boks.y >= lyd.y + lyd.height, 'musikken står under lyden');
        await lukMenu(page);

        // Først et tryk (som på iPad), så spiller musikken.
        await tryk(page);
        await page.waitForSelector('body[data-musik="spiller"]', { timeout: 10000 });
        await screenshot(page, `musik-til-${size}`);

        // Punktet slår kun musikken fra og huskes pr. profil (gæst). Menuen bliver stående.
        await aabnMenu(page);
        await knap.tap();
        await page.waitForSelector('body[data-musik="fra"]');
        assert.equal(await knap.getAttribute('aria-pressed'), 'false');
        assert.equal(await page.locator('.st-menu[open]').count(), 1, 'tænd/sluk lader menuen stå åben');
        assert.equal(await page.evaluate(() => localStorage.getItem('stjaer:aos:gaest:musik')), 'false');
        assert.equal(await page.evaluate(() => window.StjaerLyd?.erSlukket() ?? false), false, 'lydeffekterne er stadig tændt');
        await screenshot(page, `musik-fra-${size}`);

        await page.reload();
        await page.waitForSelector('body[data-ready="1"]', { timeout: 15000 });
        await page.waitForSelector('.st-top[data-klar]', { timeout: 10000 });
        await tryk(page);
        await page.waitForTimeout(500);
        assert.notEqual(await page.evaluate(() => document.body.dataset.musik), 'spiller');
        await aabnMenu(page);
        assert.equal(await page.locator(MUSIK).getAttribute('aria-pressed'), 'false');

        // Lyden slukker al lyd, også musikken, og den tænder igen med musikken tændt.
        await page.locator(MUSIK).tap();
        await page.waitForSelector('body[data-musik="spiller"]', { timeout: 10000 });
        await page.locator(LYD).tap();
        await page.waitForSelector('body[data-musik="fra"]');
        assert.equal(await page.evaluate(() => localStorage.getItem('stjaer:lyd-slukket')), '1');
        await page.locator(LYD).tap();
        await page.waitForSelector('body[data-musik="spiller"]', { timeout: 10000 });
        assert.deepEqual(errors, []);
      } finally {
        await context.close();
      }
    });
  }
});
