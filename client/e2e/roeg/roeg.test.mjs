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
  it('forsiden under /spil/aos/ har den fælles top og store knapper, og eventyret, stien og en modstander starter den første bane', async () => {
    const portal = falskPortal();
    const { context, page, errors } = await open(browser, 'ipad', STI, portal.installer);
    try {
      // Værten: sundhedstjek og streng CSP.
      assert.equal((await page.request.get(BASE_URL + STI + 'healthz')).status(), 200);
      const csp = (await page.request.get(BASE_URL + STI)).headers()['content-security-policy'];
      assert.match(csp, /script-src 'self';/);
      assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval/);

      await page.waitForSelector('.start [data-knap="eventyr"]', { timeout: 20000 });
      await page.waitForSelector('.st-top[data-klar]', { timeout: 15000 });
      assert.equal(await page.locator('.st-top > a, .st-top > details > summary').count(), 2, 'tilbage-pil og burgermenu');
      const storeKnapper = async () => {
        for (const k of await page.locator('.start button:visible').all()) {
          const b = await k.boundingBox();
          assert.ok(b.width >= 64 && b.height >= 64, `${await k.getAttribute('data-knap')}: ${b.width} x ${b.height}`);
        }
      };
      await storeKnapper();
      assert.equal((await page.locator('.start').innerText()).trim(), '', 'ingen tekst');
      await screenshot(page, 'roeg-forside-ipad');
      const f = await fingre(page);
      await trykPaaKnap(page, f, 'eventyr');
      await page.waitForSelector('.start[data-side="eventyr"] .sti-stop.naeste', { timeout: 15000 });
      await storeKnapper();
      await screenshot(page, 'roeg-sti-ipad');
      await trykPaaKnap(page, f, 'bane-skoven-1-vaelt-borgen');
      await page.waitForSelector('.start[data-side="bane"] [data-knap="spil-let"].on', { timeout: 15000 });
      assert.equal(await page.locator('.start-modstander').count(), 3, 'tre modstandere');
      await storeKnapper();
      await screenshot(page, 'roeg-modstander-ipad');
      await trykPaaKnap(page, f, 'spil-let');
      await page.waitForSelector('body[data-spil="skoven-1-vaelt-borgen"]', { timeout: 20000 });
      assert.equal(await page.locator('.start').count(), 0, 'startskærmen er væk');

      // Tilbage-pilen går ét skridt tilbage: fra banen til modstanderne (spillet gemmes), stien, forsiden og kortet.
      const pil = page.getByTestId('home');
      assert.equal(await pil.getAttribute('data-maal'), 'spil', 'i banen går pilen til spillets menu');
      await page.waitForTimeout(400);
      await pil.click();
      await page.waitForSelector('.start[data-side="bane"]', { timeout: 20000 });
      assert.equal(await page.locator('body[data-spil]').count(), 0, 'banen er lukket');
      assert.ok(new URL(page.url()).pathname.startsWith(STI), 'stadig i spillet');
      await pil.click();
      await page.waitForSelector('.start[data-side="eventyr"]', { timeout: 5000 });
      await pil.click();
      await page.waitForSelector('.start [data-knap="fortsaet-gemt"]:visible', { timeout: 5000 });
      assert.equal(await pil.getAttribute('data-maal'), 'kort', 'på forsiden går pilen til kortet');
      await screenshot(page, 'roeg-tilbage-til-forside-ipad');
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
      await page.waitForSelector('.start [data-knap="mine"]', { timeout: 20000 });
      const f = await fingre(page);
      await trykPaaKnap(page, f, 'mine');
      await trykPaaKnap(page, f, 'ny-bane');
      await page.waitForFunction(() => window.aos.editor() && document.querySelector('.editor'), null, { timeout: 20000 });
      await page.waitForTimeout(600);
      await trykPaaKnap(page, f, 'gem');
      await trykPaaKnap(page, f, 'tilbage');
      await page.waitForSelector('.start[data-side="mine"] [data-knap^="bane-egen-"]', { timeout: 15000 });
      await trykPaaKnap(page, f, await page.locator('[data-knap^="bane-egen-"]').first().getAttribute('data-knap'));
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

  it('forsiden, stien og modstanderne passer på en telefon på højkant, og alle play-knapper kan ses', async () => {
    const { context, page, errors } = await open(browser, 'hoejkant', STI);
    try {
      await page.waitForSelector('.start [data-knap="eventyr"]', { timeout: 20000 });
      const vp = page.viewportSize();
      const inde = async (navn) => {
        const b = await page.locator(`.start [data-knap="${navn}"]`).boundingBox();
        assert.ok(b.width >= 63.5 && b.height >= 63.5, `${navn} er stor nok: ${b.width} x ${b.height}`);
        assert.ok(b.x >= 0 && b.x + b.width <= vp.width + 0.5 && b.y + b.height <= vp.height + 0.5, `${navn} er inde på skærmen`);
      };
      for (const n of ['eventyr', 'byg-frit', 'alle', 'album']) await inde(n);
      assert.equal(await page.locator('[data-knap="mine"]').count(), 0, 'ingen mine baner på telefon');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'ingen vandret rulning');
      await screenshot(page, 'roeg-forside-telefon');
      const f = await fingre(page);
      await trykPaaKnap(page, f, 'eventyr');
      await trykPaaKnap(page, f, 'bane-skoven-1-vaelt-borgen');
      await page.waitForSelector('.start[data-side="bane"]', { timeout: 15000 });
      for (const s of ['let', 'normal', 'svaer']) await inde(`spil-${s}`);
      await screenshot(page, 'roeg-modstander-telefon');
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
      await page.waitForSelector('.start [data-knap="eventyr"]', { timeout: 20000 });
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
