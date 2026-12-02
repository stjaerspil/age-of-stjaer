// iPad på langs under spillet: topbjælken ligger oven på kortet (ingen grøn stribe for sig selv), og sidens theme-color
// følger landskabets græs, så browserbjælken iPadOS viser, når spillet åbnes fra portalens app, glider over i kortet.
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fingre, launch, open, screenshot, trykPaaKnap } from './helpers.mjs';

let browser;
before(async () => (browser = await launch()));
after(async () => browser?.close());

/** To kasser overlapper (med en lille margen). */
const overlapper = (a, b) => a.x < b.x + b.width - 1 && b.x < a.x + a.width - 1 && a.y < b.y + b.height - 1 && b.y < a.y + a.height - 1;
const temaFarve = (page) => page.evaluate(() => document.querySelector('meta[name="theme-color"]').getAttribute('content'));

describe('topbjælken på iPad', () => {
  it('ligger oven på kortet under spillet, og knapperne ligger ikke oven i hinanden', async () => {
    const { context, page, errors } = await open(browser, 'ipad', '/');
    try {
      const f = await fingre(page);
      await page.waitForSelector('.start [data-knap="spil"]', { timeout: 15000 });
      assert.equal(await temaFarve(page), '#2f7a22', 'startskærmen har spillets mørkegrønne farve');
      const stageFoer = await page.locator('.stage').boundingBox();
      assert.ok(stageFoer.y > 40, 'på startskærmen står topbjælken for sig selv');

      await trykPaaKnap(page, f, 'spil');
      await page.waitForSelector('body[data-spil]', { timeout: 15000 });
      await page.waitForTimeout(500);
      assert.equal(await temaFarve(page), '#8fd15c', 'under spillet har browserbjælken græssets farve');

      // Kortet går helt op til toppen, og topbjælken er gennemsigtig.
      const stage = await page.locator('.stage').boundingBox();
      assert.equal(stage.y, 0, 'kortet starter øverst på skærmen');
      const top = page.locator('#top');
      assert.equal(await top.evaluate((e) => getComputedStyle(e).backgroundColor), 'rgba(0, 0, 0, 0)');

      // Topbjælkens knapper, træ og guld, pause og fart: alle kan ses, og intet ligger oven i hinanden.
      const kasser = [];
      for (const el of await page.locator('#top .sj-btn:visible, #top button:visible').all()) kasser.push(['top', await el.boundingBox()]);
      assert.ok(kasser.length >= 2, 'topbjælken har knapper');
      kasser.push(['ressourcer', await page.locator('.ressourcer').boundingBox()]);
      for (const k of ['pause', 'fart']) {
        const b = await page.locator(`[data-knap="${k}"]`).boundingBox();
        if (b) kasser.push([k, b]);
      }
      for (let i = 0; i < kasser.length; i++)
        for (let j = i + 1; j < kasser.length; j++) {
          const [na, a] = kasser[i];
          const [nb, b] = kasser[j];
          if (na === 'top' && nb === 'top') continue;
          assert.ok(!overlapper(a, b), `${na} og ${nb} ligger ikke oven i hinanden`);
        }
      // Træ og guld står i samme række som topbjælkens knapper.
      const r = kasser.find(([n]) => n === 'ressourcer')[1];
      const hus = kasser[0][1];
      assert.ok(Math.abs(r.y + r.height / 2 - (hus.y + hus.height / 2)) < 16, 'træ og guld står på linje med knapperne');

      // Knapperne i topbjælken tager stadig trykket, og mellem dem rammer et tryk kortet.
      const midt = { x: hus.x + hus.width / 2, y: hus.y + hus.height / 2 };
      assert.ok(await page.evaluate(({ x, y }) => !!document.elementFromPoint(x, y)?.closest('#top'), midt), 'huset kan trykkes');
      const mellem = { x: Math.round(r.x / 2 + hus.x / 2 + hus.width / 2), y: midt.y };
      assert.ok(await page.evaluate(({ x, y }) => !!document.elementFromPoint(x, y)?.closest('#game'), mellem), 'mellem knapperne er kortet');

      await screenshot(page, 'topbjaelke-ipad');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });

  it('i sneen har browserbjælken sneens farve', async () => {
    const { context, page, errors } = await open(browser, 'ipad', '/?bane=sne-hold-stand');
    try {
      await page.waitForSelector('body[data-spil]', { timeout: 15000 });
      await page.waitForTimeout(500);
      assert.equal(await temaFarve(page), '#f4f8fb');
      await screenshot(page, 'topbjaelke-sne-ipad');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });
});
