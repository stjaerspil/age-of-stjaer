// Trappen i byggemenuen (Martin 13/12-2026): få bygninger fra start, nøglebygningen åbner det næste trin,
// og det, man kun har brug for én af, forsvinder fra menuen, når det er bygget.
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { fingre, launch, open, screenshot, spilNu, trykPaaKnap, trykPaaTern } from './helpers.mjs';

const spol = (page, s) => page.evaluate((x) => window.aos.spol(x), s);

let browser;
before(async () => (browser = await launch()));
after(async () => browser?.close());

const menu = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-knap^="byg-"]')]
      .filter((k) => !['byg-tilbage', 'byg-noegle'].includes(k.dataset.knap))
      .map((k) => ({ navn: k.dataset.knap.slice(4), laast: k.classList.contains('laast'), ny: k.classList.contains('ny') })),
  );
const navne = (m, laast) => m.filter((x) => x.laast === laast).map((x) => x.navn).sort();

for (const size of ['ipad', 'telefon']) {
  describe(`trappen i byggemenuen (${size})`, () => {
    it('viser fire bygninger fra start, åbner næste trin med kasernen og skjuler den ene dyrehule', async () => {
      const { context, page, errors } = await open(browser, size, '/?bane=skoven-sandkasse');
      try {
        await page.waitForSelector('body[data-spil="skoven-sandkasse"]', { timeout: 20000 });
        await page.waitForTimeout(400);
        const f = await fingre(page);
        const borg = (await spilNu(page)).bygninger.find((b) => b.navn === 'borg');
        await trykPaaKnap(page, f, 'byg');
        let m = await menu(page);
        assert.deepEqual(navne(m, false), ['hus', 'kaserne', 'mur', 'taarn']);
        assert.deepEqual(navne(m, true), ['dyrehule', 'kanontaarn', 'moelle', 'voldgrav']);
        const noegle = page.locator('[data-knap="byg-noegle"] img').first();
        assert.match(await noegle.getAttribute('src'), /kaserne/, 'nøglen er kasernen');
        for (const k of await page.locator('[data-knap^="byg-"]:visible').all()) {
          const b = await k.boundingBox();
          if ((await k.getAttribute('data-knap')) !== 'byg-noegle') assert.ok(b.width >= 63.5 && b.height >= 63.5, 'store knapper');
          assert.match((await k.innerText()).replace(/\s+/g, ''), /^[0-9]*$/, 'ingen tekst, kun tal');
        }
        await screenshot(page, `trappe-start-${size}`);
        // På telefonen prøves kun menuen (kortet er for småt til at ramme byggegrunden sikkert).
        if (size === 'telefon') return void assert.deepEqual(errors, []);

        // En låst bygning kan ikke vælges.
        await page.locator('[data-knap="byg-dyrehule"]').scrollIntoViewIfNeeded();
        await trykPaaKnap(page, f, 'byg-dyrehule');
        assert.equal((await page.evaluate(() => window.aos.skygge())).navn, null, 'den låste dyrehule blev ikke valgt');

        // Kasernen bygges med hammeren. Den forsvinder fra menuen, og trin 2 åbner med stjerner.
        await page.locator('[data-knap="byg-kaserne"]').scrollIntoViewIfNeeded();
        await trykPaaKnap(page, f, 'byg-kaserne');
        await trykPaaTern(page, f, borg.kol + 4, borg.raek - 1);
        await trykPaaKnap(page, f, 'hammer');
        m = await menu(page);
        assert.ok(!m.some((x) => x.navn === 'kaserne'), 'kasernen er væk fra menuen, mens den bygges');
        assert.deepEqual(navne(m, true), ['dyrehule', 'kanontaarn', 'moelle', 'voldgrav'], 'stadig låst, til kasernen står færdig');
        await spol(page, 60);
        m = await menu(page);
        assert.deepEqual(navne(m, false), ['dyrehule', 'hus', 'kanontaarn', 'moelle', 'mur', 'taarn', 'voldgrav']);
        assert.deepEqual(m.filter((x) => x.ny).map((x) => x.navn).sort(), ['dyrehule', 'kanontaarn', 'moelle', 'voldgrav'], 'de nye har en stjerne');
        assert.deepEqual(navne(m, true), ['bistade', 'kattecafe', 'markedsplads', 'udkigstaarn']);
        assert.match(await page.locator('[data-knap="byg-noegle"] img').first().getAttribute('src'), /moelle/, 'nu er møllen nøglen');
        await screenshot(page, `trappe-trin2-${size}`);

        // Dyrehulen bygges: stjernen forsvinder ved tryk, og hulen er væk fra menuen bagefter.
        await page.evaluate(() => window.aos.giv(500, 500));
        await page.locator('[data-knap="byg-dyrehule"]').scrollIntoViewIfNeeded();
        await trykPaaKnap(page, f, 'byg-dyrehule');
        assert.equal((await menu(page)).find((x) => x.navn === 'dyrehule').ny, false);
        await trykPaaTern(page, f, borg.kol + 4, borg.raek + 3);
        await trykPaaKnap(page, f, 'hammer');
        assert.equal((await spilNu(page)).bygninger.filter((b) => b.navn === 'dyrehule').length, 1);
        assert.ok(!(await menu(page)).some((x) => x.navn === 'dyrehule'), 'dyrehulen er væk fra menuen');
        await screenshot(page, `trappe-hule-bygget-${size}`);
        assert.deepEqual(errors, []);
      } finally {
        await context.close();
      }
    });
  });
}
