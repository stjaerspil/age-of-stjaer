// Røgtesten: kører ved hver PR og hvert push til main og skal være grøn, før en PR merges (cirka 5 minutter).
// Den prøver kun det vigtigste: spillet starter under /spil/aos/, man kan bygge, figurerne slås, og DEL sender barnet
// til portalens login. Hele browsertesten (e2e/*.test.mjs) kører om natten og kan startes i hånden (se ci.yml).
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { BASE_URL, fingre, launch, open, screenshot, spilNu, ternPunkt, trykPaaKnap } from '../helpers.mjs';
import { falskPortal } from '../falsk-portal.mjs';
import { fileURLToPath } from 'node:url';

let browser;
before(async () => (browser = await launch()));
after(async () => browser?.close());

/** Spillet ligger under /spil/aos/ på portalens domæne (værten startes med PathBase=/spil/aos). */
const STI = '/spil/aos/';

describe('røgtest', () => {
  it('startskærmen under /spil/aos/ har den fælles top og store knapper, og et tryk starter den første bane', async () => {
    const portal = falskPortal();
    const { context, page, errors } = await open(browser, 'ipad', STI, portal.installer);
    try {
      // Værten: sundhedstjek og streng CSP.
      assert.equal((await page.request.get(BASE_URL + STI + 'healthz')).status(), 200);
      const csp = (await page.request.get(BASE_URL + STI)).headers()['content-security-policy'];
      assert.match(csp, /script-src 'self';/);
      assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval/);

      await page.waitForSelector('.start [data-knap^="bane-"]', { timeout: 20000 });
      await page.waitForSelector('.st-top[data-klar]', { timeout: 15000 });
      assert.equal(await page.locator('.st-top > a, .st-top > details > summary').count(), 2, 'tilbage-pil og burgermenu');
      for (const k of await page.locator('.start button:visible').all()) {
        const b = await k.boundingBox();
        assert.ok(b.width >= 64 && b.height >= 64, `${await k.getAttribute('data-knap')}: ${b.width} x ${b.height}`);
      }
      await screenshot(page, 'roeg-start-ipad');
      await trykPaaKnap(page, await fingre(page), 'bane-skoven-1-vaelt-borgen');
      await page.waitForSelector('body[data-spil="skoven-1-vaelt-borgen"]', { timeout: 20000 });
      assert.equal(await page.locator('.start').count(), 0, 'startskærmen er væk');

      // Tilbage-pilen går ét skridt tilbage: fra banen til startskærmen (spillet gemmes), og derfra til kortet.
      const pil = page.getByTestId('home');
      assert.equal(await pil.getAttribute('data-maal'), 'spil', 'i banen går pilen til spillets menu');
      await page.waitForTimeout(400);
      await pil.click();
      await page.waitForSelector('.start [data-knap="fortsaet-gemt"]', { timeout: 20000 });
      assert.equal(await page.locator('body[data-spil]').count(), 0, 'banen er lukket');
      assert.ok(new URL(page.url()).pathname.startsWith(STI), 'stadig i spillet');
      assert.equal(await pil.getAttribute('data-maal'), 'kort', 'på startskærmen går pilen til kortet');
      await screenshot(page, 'roeg-tilbage-til-start-ipad');
      await page.getByTestId('menu').click();
      assert.equal(await page.getByTestId('kort').getAttribute('href'), '/', 'burgermenuen har altid Til bykortet');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });

  it('hammeren bygger et hus, en arbejder gør det færdigt, og en ridder slås med en trold', async () => {
    const { context, page, errors } = await open(browser, 'ipad', '/?bane=skoven-sandkasse');
    try {
      await page.waitForSelector('body[data-spil="skoven-sandkasse"]', { timeout: 20000 });
      await page.waitForTimeout(400);
      const f = await fingre(page);
      const borg = (await spilNu(page)).bygninger.find((b) => b.navn === 'borg');

      // Byg: menuen, huset, en finger lægger skyggen, og hammeren bygger.
      await trykPaaKnap(page, f, 'byg');
      await trykPaaKnap(page, f, 'byg-hus');
      const fri = await ternPunkt(page, borg.kol + 4, borg.raek + 1);
      await f.tryk(fri.x, fri.y);
      await page.locator('[data-knap="hammer"]').waitFor({ state: 'visible', timeout: 20000 });
      await trykPaaKnap(page, f, 'hammer');
      const hus = (await spilNu(page)).bygninger.find((b) => b.navn === 'hus');
      assert.ok(hus, 'huset er lagt');
      await page.evaluate(() => window.aos.spol(30));
      assert.equal((await spilNu(page)).bygninger.find((b) => b.id === hus.id).faerdig, true, 'en arbejder byggede det');
      await screenshot(page, 'roeg-hus-ipad');

      // Kamp: en ridder og en trold side om side slår hinanden.
      const [ridder, trold] = await page.evaluate(({ k, r }) => [window.aos.skab('ridder', 0, k + 3, r - 3), window.aos.skab('trold', 1, k + 4, r - 3)], {
        k: borg.kol,
        r: borg.raek,
      });
      assert.ok(ridder !== null && trold !== null, 'figurerne kunne skabes');
      await page.evaluate(() => window.aos.spol(3));
      const figurer = (await spilNu(page)).figurer;
      const skadet = [ridder, trold].filter((id) => {
        const x = figurer.find((y) => y.id === id);
        return !x || x.liv < x.maksLiv;
      });
      assert.ok(skadet.length > 0, 'de har slået hinanden');
      await screenshot(page, 'roeg-kamp-ipad');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });

  it('en bane fra editoren deles med DEL: login i portalen, og banen venter på godkendelse', async () => {
    const portal = falskPortal();
    const { context, page, errors } = await open(browser, 'ipad', STI, portal.installer);
    try {
      await page.waitForSelector('.start', { timeout: 20000 });
      const f = await fingre(page);
      await trykPaaKnap(page, f, 'editor');
      await page.waitForFunction(() => window.aos.editor() && document.querySelector('.editor'), null, { timeout: 20000 });
      await page.waitForTimeout(600);
      await trykPaaKnap(page, f, 'gem');
      await trykPaaKnap(page, f, 'tilbage');
      await page.waitForSelector('.start[data-fane="boern"]', { timeout: 15000 });
      await trykPaaKnap(page, f, 'del-bane');
      await page.waitForSelector('.start-status.status-venter', { timeout: 20000 });
      assert.equal(portal.logIndKald, 1, 'portalens login');
      assert.deepEqual(portal.tilbage, [STI], 'login sender barnet tilbage til spillet');
      assert.equal(portal.indhold.length, 1, 'banen er sendt til portalen');
      assert.equal(portal.indhold[0].status, 'pending');
      await screenshot(page, 'roeg-del-ipad');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });

  it('startskærmen passer på en telefon på højkant, og SPIL kan ses', async () => {
    const { context, page, errors } = await open(browser, 'hoejkant', STI);
    try {
      await page.waitForSelector('.start [data-knap="spil"]', { timeout: 20000 });
      const vp = page.viewportSize();
      const spil = await page.locator('.start [data-knap="spil"]').boundingBox();
      assert.ok(spil.width >= 63.5 && spil.height >= 63.5, `SPIL er stor nok: ${spil.width} x ${spil.height}`);
      assert.ok(spil.x >= 0 && spil.x + spil.width <= vp.width + 0.5 && spil.y + spil.height <= vp.height + 0.5, 'SPIL er inde på skærmen');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'ingen vandret rulning');
      await screenshot(page, 'roeg-start-telefon');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });
  it('kommer den fælles top for sent (langsom iPad), tegnes tilbage-pilen alligevel, når den kommer', async () => {
    const portal = falskPortal();
    // Toppen svarer først længe efter spillets ventetid (3 sekunder, og spillet kan være optaget af at tegne). Den sidst lagte rute vinder over helpers' egen.
    const langsomTop = async (context) => {
      await portal.installer(context);
      await context.route(
        (u) => u.pathname === '/spil/shared/stjaer-top.js',
        async (r) => {
          await new Promise((ok) => setTimeout(ok, 9000));
          await r.fulfill({ path: fileURLToPath(new URL('../../public/shared/stjaer-top.js', import.meta.url)) });
        },
      );
    };
    const { context, page, errors } = await open(browser, 'ipad', STI, langsomTop);
    try {
      await page.waitForSelector('.start [data-knap^="bane-"]', { timeout: 20000 });
      await page.waitForSelector('.st-top[data-klar] [data-testid="home"]', { state: 'visible', timeout: 20000 });
      assert.equal(await page.locator('.st-top').count(), 1, 'toppen tegnes kun én gang');
      assert.equal(await page.locator('.st-top [data-testid="home"]').getAttribute('href'), '/');
      const pil = await page.locator('.st-top [data-testid="home"]').boundingBox();
      const midt = { x: pil.x + pil.width / 2, y: pil.y + pil.height / 2 };
      assert.ok(await page.evaluate(({ x, y }) => !!document.elementFromPoint(x, y)?.closest('.st-top'), midt), 'pilen ligger øverst og kan trykkes');
      // Musikken kommer også i menuen, selv om toppen var sen.
      await page.waitForSelector('.st-panel [data-testid="punkt-musik"]', { state: 'attached', timeout: 5000 });
      await screenshot(page, 'roeg-langsom-top-ipad');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });
});
