// Spillet på en telefon: forsiden, stien, modstanderne og selve spillet på højkant og på langs. Editoren er skjult på telefon.
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fingre, launch, open, screenshot, spilBane, trykPaaKnap } from './helpers.mjs';

let browser;
before(async () => (browser = await launch()));
after(async () => browser?.close());

/** Alle synlige knapper i `vaelger` er mindst 64 punkter og ligger helt inde på skærmen. */
async function knapperPaaSkaermen(page, vaelger) {
  const vp = page.viewportSize();
  const knapper = await page.locator(`${vaelger} button:visible`).all();
  assert.ok(knapper.length > 0, `der er knapper i ${vaelger}`);
  for (const k of knapper) {
    const b = await k.boundingBox();
    const navn = await k.getAttribute('data-knap');
    assert.ok(b.width >= 63.5 && b.height >= 63.5, `${navn}: ${b.width} x ${b.height}`);
    // Banekortene og stiens baner må rulle i deres liste. Alle andre knapper skal kunne ses hele.
    if (navn?.startsWith('bane-') && (await k.evaluate((e) => e.classList.contains('start-kort') || e.classList.contains('sti-stop')))) continue;
    assert.ok(b.x >= -0.5 && b.x + b.width <= vp.width + 0.5, `${navn} er inde på skærmen i bredden (${b.x}, ${b.width})`);
    assert.ok(b.y >= -0.5 && b.y + b.height <= vp.height + 0.5, `${navn} er inde på skærmen i højden (${b.y}, ${b.height})`);
  }
}

/** To kasser overlapper (med en lille margen). */
const overlapper = (a, b) => a.x < b.x + b.width - 1 && b.x < a.x + a.width - 1 && a.y < b.y + b.height - 1 && b.y < a.y + a.height - 1;

for (const size of ['hoejkant', 'hoejkantStor', 'telefon']) {
  describe(`telefon (${size})`, () => {
    it('forsiden, stien og modstanderne passer, og der er ingen editor', async () => {
      const { context, page, errors } = await open(browser, size, '/');
      try {
        await page.waitForSelector('.start [data-knap="eventyr"]', { timeout: 15000 });
        await page.waitForTimeout(300);
        await knapperPaaSkaermen(page, '.start');
        assert.equal(await page.locator('[data-knap="mine"]').count(), 0, 'ingen mine baner (editoren)');
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'ingen vandret rulning');
        await screenshot(page, `start-${size}`);
        const f = await fingre(page);
        await trykPaaKnap(page, f, 'eventyr');
        await page.waitForSelector('.start[data-side="eventyr"] .sti-stop.naeste', { timeout: 15000 });
        await page.waitForTimeout(300);
        await knapperPaaSkaermen(page, '.start');
        // Den næste bane kan ses hele på stien.
        const vp = page.viewportSize();
        const naeste = await page.locator('.sti-stop.naeste').boundingBox();
        assert.ok(naeste.y >= 0 && naeste.y + naeste.height <= vp.height + 0.5, 'den næste bane kan ses');
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'ingen vandret rulning på stien');
        await screenshot(page, `sti-${size}`);
        await trykPaaKnap(page, f, 'bane-skoven-1-vaelt-borgen');
        await page.waitForSelector('.start[data-side="bane"]', { timeout: 15000 });
        await knapperPaaSkaermen(page, '.start');
        assert.equal(await page.locator('[data-knap="ret-bane"]').count(), 0, 'ingen pensel');
        await screenshot(page, `modstander-${size}`);
        assert.deepEqual(errors, []);
      } finally {
        await context.close();
      }
    });

    it('selve spillet: menuen passer, intet ligger oven i hinanden, og byggemenuen kan åbnes', async () => {
      const { context, page, errors } = await open(browser, size, '/');
      try {
        const f = await fingre(page);
        await spilBane(page, f, 'skoven-1-vaelt-borgen');
        await page.waitForSelector('body[data-spil]', { timeout: 15000 });
        await page.waitForTimeout(500);
        await knapperPaaSkaermen(page, '.hud');
        // Træ og guld må ikke dækkes af pause og fart.
        const ressourcer = await page.locator('.ressourcer').boundingBox();
        for (const k of ['pause', 'fart']) {
          const b = await page.locator(`[data-knap="${k}"]`).boundingBox();
          if (b) assert.ok(!overlapper(ressourcer, b), `${k} ligger ikke oven på træ og guld`);
        }
        const byg = await page.locator('[data-knap="byg"]').boundingBox();
        const alle = await page.locator('[data-knap="alle"]').boundingBox();
        assert.ok(byg && alle && !overlapper(byg, alle), 'byg og ALLE kan begge ses');
        await screenshot(page, `spil-${size}`);
        await trykPaaKnap(page, f, 'byg');
        await page.waitForSelector('[data-knap^="byg-"]', { timeout: 5000 });
        // Byggemenuen ruller sidelæns. Den første bygning skal kunne ses hele og være stor nok.
        const vp = page.viewportSize();
        const b = await page.locator('[data-knap^="byg-"]:visible').first().boundingBox();
        assert.ok(b.width >= 63.5 && b.height >= 63.5, `bygning: ${b.width} x ${b.height}`);
        assert.ok(b.x >= 0 && b.x + b.width <= vp.width && b.y + b.height <= vp.height, 'den første bygning kan ses');
        await screenshot(page, `byg-${size}`);
        assert.deepEqual(errors, []);
      } finally {
        await context.close();
      }
    });
  });
}
