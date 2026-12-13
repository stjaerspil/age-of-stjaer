import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fingre, launch, open, screenshot } from './helpers.mjs';

let browser;
before(async () => (browser = await launch()));
after(async () => browser?.close());

const spil = (page) => page.evaluate(() => window.aos.spil());
const vent = (page, ms = 250) => page.waitForTimeout(ms);

/** Åbn spillet med en bane og vent, til figurerne er tegnet. */
async function bane(size, navn) {
  const s = await open(browser, size, `/?bane=${navn}`);
  await s.page.waitForSelector(`body[data-spil="${navn}"]`, { timeout: 15000 });
  await vent(s.page, 400);
  return { ...s, f: await fingre(s.page) };
}

/** Tryk med en finger på en figur, et tern eller en knap. */
async function trykFigur(page, f, id) {
  const p = await page.evaluate((i) => window.aos.figur(i), id);
  await f.tryk(p.x, p.y);
  await vent(page);
}
/** Arbejderne går selv i gang. Lad dem nå ud til træ og guld, og giv den, der står længst fra de andre (til at ramme). */
async function enArbejder(page) {
  await page.evaluate(() => window.aos.spol(8));
  await vent(page, 300);
  const alle = (await spil(page)).figurer.filter((x) => x.navn === 'arbejder' && x.hold === 0);
  const alene = (a) => Math.min(...alle.filter((x) => x !== a).map((x) => Math.hypot(x.x - a.x, x.y - a.y)));
  return alle.sort((a, b) => alene(b) - alene(a))[0];
}
async function trykTern(page, f, kol, raek) {
  const p = await page.evaluate(([k, r]) => window.aos.tern(k, r), [kol, raek]);
  await f.tryk(p.x, p.y);
  await vent(page);
}
async function trykKnap(page, f, navn) {
  const knap = page.locator(`[data-knap="${navn}"]`);
  await knap.waitFor({ state: 'visible', timeout: 20000 }).catch(() => {});
  const b = await knap.boundingBox();
  assert.ok(b, `knappen ${navn} kan ses`);
  await f.tryk(b.x + b.width / 2, b.y + b.height / 2);
  await vent(page);
}

describe('forsiden', () => {
  it('forsiden har fem store billedkort, eventyret viser banerne på en sti med lås, og en modstander starter banen', async () => {
    const { context, page, errors } = await open(browser, 'ipad', '/');
    try {
      await page.waitForSelector('.start [data-knap="eventyr"]', { timeout: 15000 });
      const store = async () => {
        for (const k of await page.locator('.start button:visible').all()) {
          const b = await k.boundingBox();
          assert.ok(b.width >= 64 && b.height >= 64, `${await k.getAttribute('data-knap')}: store knapper`);
        }
        assert.equal((await page.locator('.start').innerText()).trim(), '', 'ingen tekst');
      };
      for (const n of ['eventyr', 'byg-frit', 'mine', 'alle', 'album']) assert.equal(await page.locator(`[data-knap="${n}"]`).count(), 1, n);
      assert.equal(await page.locator('[data-knap="fortsaet-gemt"]:visible').count(), 0, 'intet gemt spil');
      assert.equal(await page.locator('.start [class*="stjerne"], .start img[src*="stjerne"]').count(), 0, 'ingen stjerner');
      await store();
      await screenshot(page, 'start-forside-ipad');
      const f = await fingre(page);
      await trykKnap(page, f, 'eventyr');
      await page.waitForSelector('.start[data-side="eventyr"] .sti-stop.naeste', { timeout: 15000 });
      const knapper = await page.locator('.sti-stop').all();
      assert.ok(knapper.length >= 6, `mindst 6 baner med fjender: ${knapper.length}`);
      // en ny spiller: kun den første bane er åben, resten har en lås, og ridderen står ved den første
      assert.equal(await page.locator('.sti-stop.laast').count(), knapper.length - 1);
      assert.equal(await page.locator('[data-knap="bane-skoven-1-vaelt-borgen"].naeste .sti-ridder').count(), 1);
      await store();
      await screenshot(page, 'start-sti-ny-ipad');
      // en låst bane åbner ikke
      await trykKnap(page, f, 'bane-oe-vaelt-borgen');
      assert.equal(await page.locator('.start[data-side="eventyr"]').count(), 1);
      // banen: målet og tre modstandere, den lette er fremhævet, og ingen medaljer endnu
      await trykKnap(page, f, 'bane-skoven-1-vaelt-borgen');
      await page.waitForSelector('.start[data-side="bane"]', { timeout: 15000 });
      assert.equal(await page.locator('[data-knap="maal"] img[src*="fjendeborg"]').count(), 1, 'målet er den røde borg');
      assert.equal(await page.locator('[data-knap="spil-let"].on').count(), 1);
      assert.equal(await page.locator('.modstander-medalje.vundet').count(), 0);
      // én fjenderidder, to, og tre med en kæmpetrold i midten
      for (const [s, n] of [['let', 1], ['normal', 2], ['svaer', 3]]) assert.equal(await page.locator(`[data-knap="spil-${s}"] .modstander-hold img`).count(), n, s);
      assert.equal(await page.locator('[data-knap="spil-svaer"] .modstander-hold img.stor').count(), 1, 'svær har en kæmpetrold');
      await store();
      await screenshot(page, 'start-modstander-ny-ipad');
      // sværhedsgraden huskes
      await trykKnap(page, f, 'spil-let');
      await page.waitForSelector('body[data-spil="skoven-1-vaelt-borgen"]', { timeout: 15000 });
      assert.equal(await page.locator('.start').count(), 0, 'startskærmen er væk');
      const gemt = await page.evaluate(() => JSON.parse(localStorage.getItem('stjaer:aos:gaest:fremskridt')));
      assert.equal(gemt.svaerhed, 'let');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });

  it('vundne baner har medaljer, den næste bane åbner, og den næste modstander er fremhævet', async () => {
    const s = await open(browser, 'ipad', '/?kort=proeve');
    try {
      await s.page.evaluate(() =>
        localStorage.setItem('stjaer:aos:gaest:fremskridt', JSON.stringify({ stjerner: { 'skoven-1-vaelt-borgen': 3, 'skoven-2-hold-stand': 1 }, svaerhed: 'normal' })),
      );
      await s.page.goto(s.page.url().replace('?kort=proeve', ''));
      const f = await fingre(s.page);
      await trykKnap(s.page, f, 'eventyr');
      await s.page.waitForSelector('.start[data-side="eventyr"] .sti-stop.naeste', { timeout: 15000 });
      assert.equal(await s.page.locator('[data-knap="bane-skoven-1-vaelt-borgen"]').getAttribute('data-stjerner'), '3');
      assert.equal(await s.page.locator('[data-knap="bane-skoven-1-vaelt-borgen"] img[src*="medalje-guld"]').count(), 1, 'guld for svær');
      assert.equal(await s.page.locator('[data-knap="bane-skoven-2-hold-stand"] img[src*="medalje-bronze"]').count(), 1, 'bronze for let');
      assert.equal(await s.page.locator('[data-knap="bane-flod-hold-stand"].laast').count(), 0, 'floden er åben');
      assert.equal(await s.page.locator('[data-knap="bane-vulkan-vaelt-borgen"].laast').count(), 1, 'vulkanen er låst');
      // ridderen står ved den første bane uden medalje
      assert.equal(await s.page.locator('[data-knap="bane-flod-hold-stand"].naeste').count(), 1);
      await screenshot(s.page, 'start-sti-medaljer-ipad');
      // på en bane vundet på let er bronzen vundet, og normal er den næste
      await trykKnap(s.page, f, 'bane-skoven-2-hold-stand');
      await s.page.waitForSelector('.start[data-side="bane"]', { timeout: 15000 });
      assert.equal(await s.page.locator('[data-knap="maal"] img[src*="fjendeport"]').count(), 1, 'hold stand ved fjendeporten');
      assert.equal(await s.page.locator('[data-knap="spil-let"] .modstander-medalje.vundet').count(), 1);
      assert.equal(await s.page.locator('.modstander-medalje.vundet').count(), 1);
      assert.equal(await s.page.locator('[data-knap="spil-normal"].on').count(), 1);
      await screenshot(s.page, 'start-modstander-bronze-ipad');
      await trykKnap(s.page, f, 'spil-normal');
      await s.page.waitForSelector('body[data-spil="skoven-2-hold-stand"]', { timeout: 15000 });
      assert.deepEqual(s.errors, []);
    } finally {
      await s.context.close();
    }
  });

  it('spillet gemmes, og FORTSÆT starter det igen, hvor man slap', async () => {
    const { context, page, f, errors } = await bane('ipad', 'skoven-sandkasse');
    try {
      await page.evaluate(() => window.aos.spol(20));
      const foer = await spil(page);
      await page.evaluate(() => window.aos.gemNu());
      // pause og tilbage til startskærmen: FORTSÆT er der nu
      await trykKnap(page, f, 'pause');
      await trykKnap(page, f, 'banevalg');
      await page.waitForSelector('.start [data-knap="fortsaet-gemt"]:visible', { timeout: 15000 });
      await screenshot(page, 'start-fortsaet-ipad');
      // også efter en genindlæsning (iPad'en har lukket siden)
      await page.goto(page.url().replace(/\?.*$/, ''));
      await page.waitForSelector('.start [data-knap="fortsaet-gemt"]:visible', { timeout: 15000 });
      const f2 = await fingre(page);
      await trykKnap(page, f2, 'fortsaet-gemt');
      await page.waitForSelector('body[data-spil="skoven-sandkasse"]', { timeout: 15000 });
      await vent(page, 400);
      const efter = await spil(page);
      assert.ok(efter.tid >= foer.tid && efter.tid < foer.tid + 5, `tiden fortsætter: ${foer.tid} -> ${efter.tid}`);
      assert.equal(efter.figurer.length, foer.figurer.length);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });
});

describe('starten uden guide (som i Borgvogterne)', () => {
  it('arbejderne går selv efter træ og guld, og ingen hånd peger', async () => {
    const { context, page, errors } = await bane('ipad', 'skoven-1-vaelt-borgen');
    try {
      const s = await spil(page);
      assert.equal(await page.locator('.guide-haand').count(), 0, 'ingen hånd');
      const arbejdere = s.figurer.filter((x) => x.navn === 'arbejder');
      assert.equal(arbejdere.length, 3);
      assert.ok(arbejdere.every((x) => x.ordre === 'saml'), `alle er på vej efter træ eller guld: ${arbejdere.map((x) => x.ordre)}`);
      await page.evaluate(() => window.aos.spol(12));
      await vent(page, 400);
      await screenshot(page, 'start-arbejdere-ipad');
      await page.evaluate(() => window.aos.spol(50));
      const efter = await spil(page);
      assert.ok(efter.ressourcer.trae > s.ressourcer.trae, 'træet kom hjem af sig selv');
      assert.ok(efter.ressourcer.guld > s.ressourcer.guld, 'guldet kom hjem af sig selv');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });

  it('tryk på en arbejder åbner byggemenuen, og tryk på borgen lukker den igen', async () => {
    const { context, page, f, errors } = await bane('ipad', 'skoven-1-vaelt-borgen');
    try {
      const a = await enArbejder(page);
      const s = await spil(page);
      assert.equal(s.byg.aaben, false);
      await trykFigur(page, f, a.id);
      const valgt = await spil(page);
      assert.deepEqual(valgt.valgt, [a.id]);
      assert.equal(valgt.byg.aaben, true, 'byggemenuen er åben');
      const knapper = await page.locator('[data-knap^="byg-"]:visible').all();
      assert.ok(knapper.length >= 6, `bygningerne vises: ${knapper.length}`);
      for (const k of knapper) {
        const b = await k.boundingBox();
        assert.ok(b.width >= 64 && b.height >= 64, 'store knapper');
      }
      await screenshot(page, 'arbejder-byggemenu-ipad');
      // Arbejderen bygger det hus, barnet vælger.
      await page.evaluate(() => window.aos.giv(200, 200));
      await trykKnap(page, f, 'byg-hus');
      const borg = s.bygninger.find((b) => b.navn === 'borg');
      await trykTern(page, f, borg.kol + 5, borg.raek + 1);
      await trykKnap(page, f, 'hammer');
      const bygger = await spil(page);
      assert.equal(bygger.bygninger.filter((b) => b.navn === 'hus').length, 1, 'huset er lagt');
      assert.equal(bygger.figurer.find((x) => x.id === a.id).ordre, 'byg', 'den valgte arbejder bygger');
      await page.evaluate(() => window.aos.spol(40));
      const efter = await spil(page);
      assert.ok(efter.bygninger.find((b) => b.navn === 'hus').faerdig, 'huset er færdigt');
      assert.ok(['saml', 'aflever'].includes(efter.figurer.find((x) => x.id === a.id).ordre), 'arbejderen går tilbage til sit arbejde');
      // En bygning lukker byggemenuen og viser, hvad bygningen laver.
      await trykTern(page, f, borg.kol + 1, borg.raek + 1);
      const tilSidst = await spil(page);
      assert.equal(tilSidst.byg.aaben, false);
      assert.equal(tilSidst.valgtBygning, borg.id);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });
});

describe('landskaberne', () => {
  // Hvert landskab har sin egen bane. Banen starter, landskabets egne tegninger er på arket, og der er ingen fejl.
  for (const [navn, landskab] of [
    ['flod-hold-stand', 'flod'],
    ['vulkan-vaelt-borgen', 'vulkan'],
    ['sne-hold-stand', 'sne'],
    ['jungle-vaelt-borgen', 'jungle'],
    ['oe-vaelt-borgen', 'oe'],
  ]) {
    it(`${landskab}: banen ${navn} starter med landskabets egen grafik`, async () => {
      const { context, page, errors } = await bane('ipad', navn);
      try {
        const g = await page.evaluate(() => window.aos.grafik());
        assert.ok(g.endelige.some((n) => n.startsWith(`landskaber/${landskab}/`)), 'landskabets tegninger er på arket');
        const ark = g.ark.find((a) => a.navn === 'ark');
        assert.ok(ark.hoejde <= 4096, 'landskaberne kan være på ét ark');
        await page.evaluate(() => window.aos.zoom(1));
        await vent(page, 600);
        await screenshot(page, `landskab-${landskab}-ipad`);
        assert.deepEqual(errors, []);
      } finally {
        await context.close();
      }
    });
  }
});

describe('spillet med fingre på iPad', () => {
  it('menuen har ingen tekst, og alle knapper er mindst 64 punkter', async () => {
    const { context, page, errors } = await bane('ipad', 'skoven-1-vaelt-borgen');
    try {
      const knapper = await page.locator('.hud button:visible').all();
      // pause, fart, byggeri og ALLE (huskeboksene er fjernet)
      assert.ok(knapper.length >= 4, `knapper: ${knapper.length}`);
      for (const k of knapper) {
        const b = await k.boundingBox();
        assert.ok(b.width >= 64 && b.height >= 64, `${await k.getAttribute('data-knap')}: ${b.width} x ${b.height}`);
      }
      // Kun tal må stå som tekst (træ, guld, figurer og antal).
      const tekst = await page.locator('.hud').innerText();
      assert.match(tekst.replace(/\s+/g, ''), /^[0-9/]*$/, `kun tal: ${tekst}`);
      await screenshot(page, 'spil-start-ipad');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });

  it('tryk på en arbejder vælger den, og tryk på guld sender den efter guld', async () => {
    const { context, page, f, errors } = await bane('ipad', 'skoven-1-vaelt-borgen');
    try {
      const a = await enArbejder(page);
      const s = await spil(page);
      await trykFigur(page, f, a.id);
      assert.deepEqual((await spil(page)).valgt, [a.id]);
      assert.ok(await page.locator('[data-knap="byg-hus"]').isVisible(), 'byggemenuen vises nederst');
      await screenshot(page, 'spil-arbejder-valgt-ipad');
      // Det nærmeste guld ved borgen.
      const fundet = await page.evaluate(() => {
        const borg = window.aos.spil().bygninger.find((b) => b.navn === 'borg');
        let bedst = null;
        for (let r = borg.raek - 15; r < borg.raek + 15; r++)
          for (let k = borg.kol - 15; k < borg.kol + 15; k++)
            if (window.aos.terraen(k, r) === 'guld' && (!bedst || Math.hypot(k - borg.kol, r - borg.raek) < Math.hypot(bedst[0] - borg.kol, bedst[1] - borg.raek))) bedst = [k, r];
        return bedst;
      });
      assert.ok(fundet, 'der er guld tæt på borgen');
      await trykTern(page, f, fundet[0], fundet[1]);
      const efter = (await spil(page)).figurer.find((x) => x.id === a.id);
      assert.equal(efter.ordre, 'saml');
      await page.evaluate(() => window.aos.spol(40));
      assert.ok((await spil(page)).ressourcer.guld > s.ressourcer.guld, 'guldet kom hjem');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });

  it('tryk på borgen viser, hvad den laver, og et tryk på arbejderen laver en ny', async () => {
    const { context, page, f, errors } = await bane('ipad', 'skoven-1-vaelt-borgen');
    try {
      const s = await spil(page);
      const borg = s.bygninger.find((b) => b.navn === 'borg');
      await trykTern(page, f, borg.kol + 1, borg.raek + 1);
      assert.equal((await spil(page)).valgtBygning, borg.id);
      await screenshot(page, 'spil-borg-valgt-ipad');
      await trykKnap(page, f, 'laver-arbejder');
      assert.equal((await spil(page)).bygninger.find((b) => b.id === borg.id).koe, 1);
      await page.evaluate(() => window.aos.spol(20));
      const antal = (await spil(page)).figurer.filter((x) => x.navn === 'arbejder').length;
      assert.equal(antal, s.figurer.filter((x) => x.navn === 'arbejder').length + 1);
      await trykKnap(page, f, 'tilbage');
      assert.equal((await spil(page)).valgtBygning, null);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });

  it('ALLE vælger alle, og tryk på jorden sender dem. Der er ingen huskebokse', async () => {
    const { context, page, f, errors } = await bane('ipad', 'skoven-1-vaelt-borgen');
    try {
      const s = await spil(page);
      assert.equal(await page.locator('[data-knap^="gruppe-"]').count(), 0, 'huskeboksene er væk');
      await trykKnap(page, f, 'alle');
      assert.equal((await spil(page)).valgt.length, s.figurer.length, 'uden soldater vælger ALLE arbejderne');
      assert.equal(await page.locator('[data-knap="valgt"]:visible').count(), 1, 'det valgte vises nederst');
      await screenshot(page, 'spil-alle-ipad');
      const borg = s.bygninger.find((b) => b.navn === 'borg');
      await trykTern(page, f, borg.kol + 4, borg.raek + 1);
      const efter = await spil(page);
      assert.ok(efter.figurer.every((x) => x.ordre === 'gaa'), 'alle går');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });

  it('lyd: byggeri, nye figurer og kamp giver lyd, og talen siger tingens navn første gang', async () => {
    const { context, page, f, errors } = await bane('ipad', 'skoven-1-vaelt-borgen');
    try {
      const lyde = () => page.evaluate(() => window.aos.lyde());
      const s = await spil(page);
      const borg = s.bygninger.find((b) => b.navn === 'borg');
      // Talefilen hentes fra værten (CSP tillader det), når barnet trykker på borgen første gang.
      const tale = page.waitForResponse((r) => /\/assets\/borg-[^/]*\.mp3$/.test(r.url()), { timeout: 8000 });
      await trykTern(page, f, borg.kol + 1, borg.raek + 1);
      assert.ok((await lyde()).includes('tale:borg'), 'borgens navn siges ved første tryk');
      assert.equal((await tale).status(), 200, 'talefilen kan hentes');
      await trykKnap(page, f, 'laver-arbejder');
      assert.ok((await lyde()).includes('tale:arbejder'));
      await page.evaluate(() => window.aos.spol(20));
      assert.ok((await lyde()).includes('klar'), 'en ny arbejder siger klar');
      await trykKnap(page, f, 'tilbage');
      // En T-rex brøler, når den bliver lavet, og en kamp giver lyd.
      await page.evaluate(([k, r]) => window.aos.saet('dinorede', 0, k, r), [borg.kol + 4, borg.raek + 4]);
      await page.evaluate(([k, r]) => window.aos.skab('fjenderidder', 1, k, r), [borg.kol + 3, borg.raek - 1]);
      await page.evaluate(() => window.aos.giv(500, 500));
      await trykTern(page, f, borg.kol + 5, borg.raek + 5);
      await trykKnap(page, f, 'laver-trex');
      await page.evaluate(() => window.aos.spol(25));
      const efter = await lyde();
      assert.ok(efter.includes('broel'), `T-rex brøler (${efter.join(' ')})`);
      assert.ok(efter.includes('slag') || efter.includes('puf'), 'kampen kan høres');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });

  it('pause stopper tiden, og fart-knappen gør det hurtigere', async () => {
    const { context, page, f, errors } = await bane('ipad', 'skoven-sandkasse');
    try {
      await trykKnap(page, f, 'pause');
      const t0 = (await spil(page)).tid;
      await vent(page, 600);
      assert.equal((await spil(page)).tid, t0, 'tiden står stille');
      await screenshot(page, 'spil-pause-ipad');
      await trykKnap(page, f, 'fortsaet');
      await trykKnap(page, f, 'fart');
      assert.equal((await spil(page)).fart, 2);
      assert.equal((await spil(page)).pause, false);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });

  it('når banen er slut, kommer et slutkort, og man kan spille igen', async () => {
    const { context, page, f, errors } = await bane('ipad', 'skoven-2-hold-stand');
    try {
      for (let i = 0; i < 40 && (await spil(page)).resultat === 'igang'; i++) await page.evaluate(() => window.aos.spol(30));
      const res = (await spil(page)).resultat;
      assert.notEqual(res, 'igang');
      await page.waitForSelector(`.bagtaeppe[data-resultat="${res}"]`);
      await screenshot(page, `spil-slut-${res}-ipad`);
      await trykKnap(page, f, 'igen');
      await page.waitForSelector('body[data-spil="skoven-2-hold-stand"]');
      await vent(page, 500);
      const ny = await spil(page);
      assert.equal(ny.resultat, 'igang');
      assert.ok(ny.tid < 5, 'banen startede forfra');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });
});

describe('samlealbummet', () => {
  it('en ny figur dukker op i spillet og i albummet, og et tryk på den siger navnet', async () => {
    const { context, page, f, errors } = await bane('ipad', 'skoven-sandkasse');
    try {
      const s = await spil(page);
      const borg = s.bygninger.find((b) => b.navn === 'borg');
      await trykTern(page, f, borg.kol + 1, borg.raek + 1);
      await trykKnap(page, f, 'laver-arbejder');
      await page.evaluate(() => window.aos.spol(20));
      await page.waitForSelector('.album-ny[data-figur="arbejder"]', { timeout: 5000 });
      await vent(page, 500);
      await screenshot(page, 'album-ny-figur-ipad');
      const gemt = await page.evaluate(() => JSON.parse(localStorage.getItem('stjaer:aos:gaest:album')));
      assert.deepEqual(gemt, ['arbejder']);
      // Tilbage til startskærmen og ind i albummet.
      await trykKnap(page, f, 'tilbage');
      await trykKnap(page, f, 'pause');
      await trykKnap(page, f, 'banevalg');
      await page.waitForSelector('.start [data-knap="album"]');
      await trykKnap(page, f, 'album');
      await page.waitForSelector('.album[data-fundet="1"]');
      assert.equal(await page.locator('.album-plads.fundet').count(), 1);
      assert.ok((await page.locator('.album-plads').count()) >= 15, 'en plads til hver figur');
      assert.match((await page.locator('.album').innerText()).trim(), /^1 \/ \d+$/, 'kun tal, ingen tekst');
      for (const k of await page.locator('.album button:visible').all()) {
        const b = await k.boundingBox();
        assert.ok(b.width >= 64 && b.height >= 64, `${await k.getAttribute('data-knap')}: store knapper`);
      }
      await screenshot(page, 'album-ipad');
      await trykKnap(page, f, 'album-arbejder');
      assert.ok((await page.evaluate(() => window.aos.lyde())).includes('tale:arbejder'));
      await trykKnap(page, f, 'album-tilbage');
      assert.equal(await page.locator('.album').count(), 0);
      assert.equal(await page.locator('.start').count(), 1);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });

  it('på telefon kan albummet ses, og pladserne er mindst 64 punkter', async () => {
    const { context, page, errors } = await open(browser, 'telefon', '/');
    try {
      await page.waitForSelector('.start [data-knap="album"]', { timeout: 15000 });
      await page.locator('[data-knap="album"]').click();
      await page.waitForSelector('.album[data-fundet="0"]');
      for (const k of await page.locator('.album button:visible').all()) {
        const b = await k.boundingBox();
        assert.ok(b.width >= 64 && b.height >= 64, `${await k.getAttribute('data-knap')}: store knapper`);
      }
      await screenshot(page, 'album-telefon');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });
});

describe('spillet på PC med mus og på telefon', () => {
  it('musen vælger og sender en figur', async () => {
    const { context, page, errors } = await open(browser, 'pc', '/?bane=skoven-sandkasse');
    try {
      await page.waitForSelector('body[data-spil]', { timeout: 15000 });
      await vent(page, 400);
      const a = await enArbejder(page);
      const p = await page.evaluate((i) => window.aos.figur(i), a.id);
      await page.mouse.click(p.x, p.y);
      assert.deepEqual((await spil(page)).valgt, [a.id]);
      // Et tern med græs ved borgen (byggemenuen er åben forneden, så der trykkes oppe på kortet).
      const borg = (await spil(page)).bygninger.find((x) => x.navn === 'borg');
      const t = await page.evaluate(([k, r]) => window.aos.tern(k, r), [borg.kol + 4, borg.raek + 1]);
      await page.mouse.click(t.x, t.y);
      assert.equal((await spil(page)).figurer.find((x) => x.id === a.id).ordre, 'gaa');
      await screenshot(page, 'spil-pc');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });

  it('på telefon kan menuen ses, og knapperne er mindst 64 punkter', async () => {
    const { context, page, errors } = await open(browser, 'telefon', '/?bane=skoven-1-vaelt-borgen');
    try {
      await page.waitForSelector('body[data-spil]', { timeout: 15000 });
      await vent(page, 400);
      for (const k of await page.locator('.hud button:visible').all()) {
        const b = await k.boundingBox();
        assert.ok(b.width >= 63.5 && b.height >= 63.5, `${await k.getAttribute('data-knap')}: ${b.width} x ${b.height}`);
      }
      await screenshot(page, 'spil-telefon');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });
});
