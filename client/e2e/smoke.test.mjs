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

        // Topbjælken fra portalen tegnes, selv om portalen ikke svarer (så er der en log ind-knap).
        await page.waitForSelector('#top [data-testid="home"]', { timeout: 8000 }).catch(() => {});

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
      assert.match(csp, /script-src 'self' https:\/\/stjaerspillet\.dk;/);
      assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval/);
    } finally {
      await context.close();
    }
  });
});
