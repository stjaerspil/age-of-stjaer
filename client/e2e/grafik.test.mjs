/**
 * Fase 5: den endelige grafik (borgen, arbejderen og skoven) i det rigtige spil, i iPad-størrelse.
 * Skærmbillederne er dem, Martin godkender stilen på (sammen med en rigtig iPad).
 */
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fingre, launch, open, screenshot, trykPaaKnap, trykPaaTern } from './helpers.mjs';

let browser;
before(async () => (browser = await launch()));
after(async () => browser?.close());

const BANE = 'skoven-1-vaelt-borgen';

describe('grafikstilen i spillet', () => {
  it('borgen, arbejderen og skoven tegnes med den endelige grafik, skarpt ved alle zoom og uden CSP-brud', async () => {
    const { context, page, errors } = await open(browser, 'ipad', `/?bane=${BANE}`);
    try {
      await page.waitForSelector(`body[data-spil="${BANE}"]`, { timeout: 15000 });
      const g = await page.evaluate(() => window.aos.grafik());
      for (const navn of ['bygninger/borg/borg', 'figurer/arbejder/staa', 'figurer/arbejder/gaa-3', 'landskaber/skoven/fyr', 'landskaber/skoven/jord-graes-0']) {
        assert.ok(g.endelige.includes(navn), `${navn} ligger på billedarket`);
      }
      // Billedarket skal kunne være på grafikkortet i en iPad (højst 4096 x 4096) og være en potens af 2 (mipmaps).
      assert.ok(g.bredde <= 4096 && g.hoejde <= 4096, `billedark ${g.bredde} x ${g.hoejde}`);
      assert.equal(g.bredde & (g.bredde - 1), 0);
      assert.equal(g.hoejde & (g.hoejde - 1), 0);

      const s = await page.evaluate(() => window.aos.spil());
      const borg = s.bygninger.find((b) => b.navn === 'borg');
      const arbejder = s.figurer.find((f) => f.navn === 'arbejder');
      assert.ok(borg && arbejder);

      for (const z of [0.4, 1, 2]) {
        await page.evaluate((zz) => window.aos.zoom(zz), z);
        await page.waitForTimeout(500);
        await screenshot(page, `grafik-ipad-zoom-${z}`);
      }

      // Send arbejderne om bag borgen: de går (gangen skifter billede) og skjules rigtigt af borgen.
      const f = await fingre(page);
      await trykPaaKnap(page, f, 'alle');
      await trykPaaTern(page, f, borg.kol + 2, borg.raek - 1);
      await page.evaluate(() => window.aos.spol(1.2));
      await page.waitForTimeout(300);
      await screenshot(page, 'grafik-ipad-arbejder-gaar-bag-borgen');
      const efter = (await page.evaluate(() => window.aos.spil())).figurer.find((x) => x.id === arbejder.id);
      assert.ok(efter.x !== arbejder.x || efter.y !== arbejder.y, 'arbejderen går');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });
});
