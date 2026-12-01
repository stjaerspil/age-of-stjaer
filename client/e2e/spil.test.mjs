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

describe('banevalg', () => {
  it('startsiden viser banerne som billeder, og et tryk starter banen', async () => {
    const { context, page, errors } = await open(browser, 'ipad', '/');
    try {
      await page.waitForSelector('[data-knap^="bane-"]', { timeout: 15000 });
      const knapper = await page.locator('[data-knap^="bane-"]').all();
      assert.ok(knapper.length >= 7, `mindst 6 baner og sandkassen: ${knapper.length}`);
      for (const k of knapper) {
        const b = await k.boundingBox();
        assert.ok(b.width >= 64 && b.height >= 64, 'store knapper');
        assert.equal((await k.innerText()).trim(), '', 'ingen tekst');
      }
      await screenshot(page, 'spil-banevalg-ipad');
      const f = await fingre(page);
      await trykKnap(page, f, 'bane-skoven-1-vaelt-borgen');
      await page.waitForSelector('body[data-spil="skoven-1-vaelt-borgen"]', { timeout: 15000 });
      assert.equal(await page.locator('.bagtaeppe').count(), 0, 'banevalget er væk');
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
      assert.ok(knapper.length >= 6);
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
      const s = await spil(page);
      const a = s.figurer.find((x) => x.navn === 'arbejder');
      await trykFigur(page, f, a.id);
      assert.deepEqual((await spil(page)).valgt, [a.id]);
      assert.equal(await page.locator('[data-knap="valgt"]:visible').count(), 1, 'det valgte vises nederst');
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

  it('ALLE vælger alle, en gruppe gemmer valget, og tryk på jorden sender dem', async () => {
    const { context, page, f, errors } = await bane('ipad', 'skoven-1-vaelt-borgen');
    try {
      const s = await spil(page);
      await trykKnap(page, f, 'alle');
      assert.equal((await spil(page)).valgt.length, s.figurer.length, 'uden soldater vælger ALLE arbejderne');
      await trykKnap(page, f, 'gruppe-1');
      assert.equal((await spil(page)).grupper[0].length, s.figurer.length);
      await trykFigur(page, f, s.figurer[0].id);
      assert.equal((await spil(page)).valgt.length, 1);
      await trykKnap(page, f, 'gruppe-1');
      assert.equal((await spil(page)).valgt.length, s.figurer.length, 'gruppen vælges igen');
      await screenshot(page, 'spil-gruppe-ipad');
      const borg = s.bygninger.find((b) => b.navn === 'borg');
      await trykTern(page, f, borg.kol + 4, borg.raek + 1);
      const efter = await spil(page);
      assert.ok(efter.figurer.every((x) => x.ordre === 'gaa'), 'alle går');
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

describe('spillet på PC med mus og på telefon', () => {
  it('musen vælger og sender en figur', async () => {
    const { context, page, errors } = await open(browser, 'pc', '/?bane=skoven-sandkasse');
    try {
      await page.waitForSelector('body[data-spil]', { timeout: 15000 });
      await vent(page, 400);
      const a = (await spil(page)).figurer[0];
      const p = await page.evaluate((i) => window.aos.figur(i), a.id);
      await page.mouse.click(p.x, p.y);
      assert.deepEqual((await spil(page)).valgt, [a.id]);
      const t = await page.evaluate(() => window.aos.tern(30, 30));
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
