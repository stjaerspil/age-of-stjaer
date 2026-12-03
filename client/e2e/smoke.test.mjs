import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { BASE_URL, launch, open, screenshot, SIZES } from './helpers.mjs';

let browser;
before(async () => (browser = await launch()));
after(async () => browser?.close());

for (const size of Object.keys(SIZES)) {
  describe(`startsiden på ${size}`, () => {
    it('viser spillet uden fejl og uden at scrolle', async () => {
      const { context, page, errors } = await open(browser, size);
      try {
        await page.waitForSelector('body[data-ready="1"]', { timeout: 15000 });
        assert.match(await page.title(), /Age Of Stjær/);

        const canvas = await page.locator('#game canvas').boundingBox();
        assert.ok(canvas && canvas.width > 300 && canvas.height > 200, 'kortet fylder skærmen');

        // Den fælles top tegnes, selv om portalen ikke svarer: kun tilbage-pil og burgermenu.
        await page.waitForSelector('.st-top[data-klar]', { timeout: 8000 });
        assert.equal(await page.locator('.st-top > a, .st-top > details > summary').count(), 2);
        assert.equal(await page.locator('.sj-top, #top').count(), 0, 'den gamle topbjælke er væk');

        const scroll = await page.evaluate(() => ({
          x: document.documentElement.scrollWidth - window.innerWidth,
          y: document.documentElement.scrollHeight - window.innerHeight,
        }));
        assert.ok(scroll.x <= 0 && scroll.y <= 0, `siden må ikke scrolle: ${JSON.stringify(scroll)}`);

        await screenshot(page, `start-${size}`);
        assert.deepEqual(errors, []);
      } finally {
        await context.close();
      }
    });
  });
}

describe('værten', () => {
  it('sender portalens CSP og har /healthz', async () => {
    const { context, page } = await open(browser, 'ipad');
    try {
      const res = await page.request.get(BASE_URL + '/healthz');
      assert.equal(res.status(), 200);
      const csp = (await page.request.get(BASE_URL + '/')).headers()['content-security-policy'];
      assert.match(csp, /script-src 'self';/);
      assert.doesNotMatch(csp, /https?:/, 'ingen fremmede domæner');
      assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval/);
    } finally {
      await context.close();
    }
  });
});

describe('hjemmeskærmen', () => {
  it('spillet har intet eget manifest: portalens gælder hele domænet', async () => {
    const { context, page, errors } = await open(browser, 'ipad');
    try {
      await page.waitForSelector('body[data-ready="1"]', { timeout: 15000 });
      assert.equal(await page.locator('link[rel="manifest"]').count(), 0);
      assert.equal(await page.locator('meta[name^="apple-mobile-web-app"]').count(), 0);
      assert.equal(await page.evaluate(() => navigator.serviceWorker?.getRegistrations().then((r) => r.length) ?? 0), 0, 'ingen service worker');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });
});
