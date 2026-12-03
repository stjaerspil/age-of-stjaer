import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { launch, open, screenshot } from './helpers.mjs';

let browser;

/** Et tryk midt i topbjælken, hvor der ikke er knapper (iPad giver først lyd efter et tryk). */
async function tryk(page) {
  const top = await page.locator('#top').boundingBox();
  await page.touchscreen.tap(top.x + top.width / 2, top.y + top.height / 2);
}
before(async () => (browser = await launch()));
after(async () => browser?.close());

describe('musikken', () => {
  for (const size of ['ipad', 'telefon']) {
    it(`starter efter et tryk og kan slås fra med sin egen knap, som huskes (${size})`, async () => {
      const { context, page, errors } = await open(browser, size, '/');
      try {
        await page.waitForSelector('body[data-ready="1"]', { timeout: 15000 });
        const knap = page.locator('#top [data-testid="musik"]');
        await knap.waitFor({ timeout: 10000 });
        assert.equal(await knap.getAttribute('aria-pressed'), 'true');
        const boks = await knap.boundingBox();
        assert.ok(boks && boks.width >= 56 && boks.height >= 56, `knappen er stor nok til en finger: ${JSON.stringify(boks)}`);
        // Højttaleren og musikken ligger ved siden af hinanden.
        const lyd = await page.locator('#top [data-testid="sound"]').boundingBox();
        assert.ok(lyd && Math.abs(lyd.y - boks.y) < 4, 'musikknappen sidder ved højttaleren');

        // Først et tryk (som på iPad), så spiller musikken.
        await tryk(page);
        await page.waitForSelector('body[data-musik="spiller"]', { timeout: 10000 });
        await screenshot(page, `musik-til-${size}`);

        // Knappen slår kun musikken fra og huskes pr. profil (gæst).
        await knap.tap();
        await page.waitForSelector('body[data-musik="fra"]');
        assert.equal(await knap.getAttribute('aria-pressed'), 'false');
        assert.equal(await page.evaluate(() => localStorage.getItem('stjaer:aos:gaest:musik')), 'false');
        assert.equal(await page.evaluate(() => window.StjaerLyd?.erSlukket() ?? false), false, 'lydeffekterne er stadig tændt');
        await screenshot(page, `musik-fra-${size}`);

        await page.reload();
        await page.waitForSelector('body[data-ready="1"]', { timeout: 15000 });
        await page.locator('#top [data-testid="musik"]').waitFor();
        assert.equal(await page.locator('#top [data-testid="musik"]').getAttribute('aria-pressed'), 'false');
        await tryk(page);
        await page.waitForTimeout(500);
        assert.notEqual(await page.evaluate(() => document.body.dataset.musik), 'spiller');

        // Højttaleren slukker al lyd, også musikken, og den tænder igen med musikknappen tændt.
        await page.locator('#top [data-testid="musik"]').tap();
        await page.waitForSelector('body[data-musik="spiller"]', { timeout: 10000 });
        await page.locator('#top [data-testid="sound"]').tap();
        await page.waitForSelector('body[data-musik="fra"]');
        await page.locator('#top [data-testid="sound"]').tap();
        await page.waitForSelector('body[data-musik="spiller"]', { timeout: 10000 });
        assert.deepEqual(errors, []);
      } finally {
        await context.close();
      }
    });
  }
});
