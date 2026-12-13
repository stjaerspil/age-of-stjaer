// Baneeditoren (fase 9): et barn tegner en bane med fingrene, prøver den og gemmer den på iPad'en.
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fingre, launch, open, screenshot, ternPunkt, trykPaaKnap, trykPaaTern } from './helpers.mjs';

let browser;
before(async () => (browser = await launch()));
after(async () => browser?.close());

const ed = (page) => page.evaluate(() => window.aos.editor());
const vent = (page, ms = 250) => page.waitForTimeout(ms);

/** Åbn editoren fra forsiden: mine baner og kortet med penslen. */
async function editor(size) {
  const s = await open(browser, size, '/');
  await s.page.waitForSelector('.start [data-knap="mine"]', { timeout: 15000 });
  const f = await fingre(s.page);
  await trykPaaKnap(s.page, f, 'mine');
  await trykPaaKnap(s.page, f, 'ny-bane');
  await s.page.waitForFunction(() => window.aos.editor() && document.querySelector('.editor'), null, { timeout: 15000 });
  await vent(s.page, 600);
  return { ...s, f };
}

async function storeKnapperUdenTekst(page) {
  for (const k of await page.locator('.editor button:visible').all()) {
    const b = await k.boundingBox();
    assert.ok(b.width >= 64 && b.height >= 64, `${await k.getAttribute('data-knap')}: ${b.width} x ${b.height}`);
  }
  assert.equal((await page.locator('.editor').innerText()).trim(), '', 'ingen tekst');
}

describe('baneeditoren', () => {
  it('åbner med en bane, der kan spilles med det samme, med store knapper og uden tekst', async () => {
    const { context, page, errors } = await editor('ipad');
    try {
      const e = await ed(page);
      assert.equal(e.ok, true);
      assert.deepEqual(e.ting.map((t) => t.navn), ['borg', 'fjendeborg']);
      assert.equal(e.titel.length, 3, 'en titel af tre billeder');
      assert.equal(await page.locator('.ed-status[data-ok="true"]').count(), 1);
      await storeKnapperUdenTekst(page);
      await screenshot(page, 'editor-ipad');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });

  it('maler med én finger, flytter kortet med to, og fortryder', async () => {
    const { context, page, errors, f } = await editor('ipad');
    try {
      await trykPaaKnap(page, f, 'mal-vand');
      const borg = (await ed(page)).ting[0];
      const r = borg.raek - 6;
      const fra = await ternPunkt(page, borg.kol + 4, r);
      const til = await ternPunkt(page, borg.kol + 14, r);
      await f.bevaeg([[fra.x, fra.y]], [[til.x, til.y]], 20);
      await vent(page);
      for (let k = borg.kol + 4; k <= borg.kol + 14; k++) assert.equal(await page.evaluate(([a, b]) => window.aos.editorTern(a, b), [k, r]), 'vand', `tern ${k}`);
      assert.equal((await ed(page)).kanFortryde, true);
      // to fingre maler ikke
      const foer = (await ed(page)).terraen;
      const midt = await ternPunkt(page, borg.kol + 10, borg.raek + 10);
      await f.bevaeg([[midt.x - 40, midt.y], [midt.x + 40, midt.y]], [[midt.x - 120, midt.y], [midt.x + 120, midt.y]]);
      await vent(page);
      assert.deepEqual((await ed(page)).terraen, foer, 'et knib maler ikke');
      await screenshot(page, 'editor-flod-ipad');
      await trykPaaKnap(page, f, 'fortryd');
      assert.notEqual(await page.evaluate(([a, b]) => window.aos.editorTern(a, b), [borg.kol + 9, r]), 'vand');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });

  it('flytter borgen, fjerner fjenden med et tryk og viser fejlen med billeder', async () => {
    const { context, page, errors, f } = await editor('ipad');
    try {
      let e = await ed(page);
      const [borg, fjende] = e.ting;
      // træk borgen 6 tern ned
      await trykPaaKnap(page, f, 'byg-borg');
      const a = await ternPunkt(page, borg.kol + 0.5, borg.raek + 0.5);
      const b = await ternPunkt(page, borg.kol + 0.5, borg.raek + 6.5);
      await f.bevaeg([[a.x, a.y]], [[b.x, b.y]], 15);
      await vent(page);
      e = await ed(page);
      assert.deepEqual(e.ting[0], { navn: 'borg', hold: 0, kol: borg.kol, raek: borg.raek + 6 });
      // et tryk på fjenden fjerner den: banen kan ikke spilles, og PRØV starter ikke
      await trykPaaKnap(page, f, 'byg-fjende');
      await trykPaaTern(page, f, fjende.kol + 0.5, fjende.raek + 0.5);
      e = await ed(page);
      assert.equal(e.ting.length, 1);
      assert.equal(e.ok, false);
      assert.equal(await page.locator('.ed-del.fejl[data-del="fjende"]').count(), 1);
      await screenshot(page, 'editor-fejl-ipad');
      await trykPaaKnap(page, f, 'proev');
      assert.equal(await page.evaluate(() => document.body.dataset.spil ?? null), null, 'en bane med fejl startes ikke');
      // en ny fjende
      await trykPaaTern(page, f, fjende.kol - 4, fjende.raek - 8);
      e = await ed(page);
      assert.equal(e.ting.length, 2);
      assert.equal(e.ok, true);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });

  it('skifter banetype, landskab, størrelse og titel', async () => {
    const { context, page, errors, f } = await editor('ipad');
    try {
      await trykPaaKnap(page, f, 'banetype-hold-stand');
      assert.equal((await ed(page)).ting[1].navn, 'fjendeport');
      await trykPaaKnap(page, f, 'landskab');
      await screenshot(page, 'editor-landskaber-ipad');
      await trykPaaKnap(page, f, 'landskab-vulkan');
      await page.waitForFunction(() => window.aos.editor().landskab === 'vulkan');
      await vent(page, 500);
      const e = await ed(page);
      assert.equal(e.terraen.vand, 0, 'intet vand på vulkanen');
      assert.ok(e.terraen.lava > 0, 'søen er blevet til lava');
      assert.equal(await page.locator('[data-knap="mal-lava"]').count(), 1);
      assert.equal(await page.locator('[data-knap="mal-vand"]').count(), 0);
      await screenshot(page, 'editor-vulkan-ipad');
      await trykPaaKnap(page, f, 'stoerrelse-lille');
      await page.waitForFunction(() => window.aos.editor().n === 48);
      assert.equal((await ed(page)).ok, true);
      await trykPaaKnap(page, f, 'titel-1');
      await trykPaaKnap(page, f, 'titel-kat');
      assert.equal((await ed(page)).titel[0], 'kat');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });

  it('PRØV spiller banen og går tilbage til editoren, GEM lægger den under børnenes baner', async () => {
    const { context, page, errors, f } = await editor('ipad');
    try {
      await trykPaaKnap(page, f, 'titel-1');
      await trykPaaKnap(page, f, 'titel-trex');
      await trykPaaKnap(page, f, 'proev');
      await page.waitForSelector('body[data-spil="proev"]', { timeout: 15000 });
      await vent(page, 500);
      await screenshot(page, 'editor-proev-ipad');
      await trykPaaKnap(page, f, 'pause');
      await trykPaaKnap(page, f, 'banevalg');
      await page.waitForFunction(() => window.aos.editor()?.titel[0] === 'trex', null, { timeout: 15000 });
      // gem to gange: den samme bane gemmes kun én gang
      await trykPaaKnap(page, f, 'gem');
      await trykPaaKnap(page, f, 'gem');
      const liste = await page.evaluate(() => JSON.parse(localStorage.getItem('stjaer:aos:gaest:egne-baner')));
      assert.equal(liste.length, 1);
      await trykPaaKnap(page, f, 'tilbage');
      await page.waitForSelector('.start[data-side="mine"]', { timeout: 15000 });
      const navn = `bane-egen-${liste[0].id}`;
      assert.equal(await page.locator(`[data-knap="${navn}"]`).count(), 1);
      assert.equal(await page.locator('.start-titel img').count(), 3);
      await screenshot(page, 'boernenes-baner-ipad');
      // banen og en modstander starter den
      await trykPaaKnap(page, f, navn);
      await page.waitForSelector('.start[data-side="bane"] [data-knap="ret-bane"]', { timeout: 15000 });
      await screenshot(page, 'boernenes-bane-modstander-ipad');
      await trykPaaKnap(page, f, 'spil-normal');
      await page.waitForSelector(`body[data-spil="egen-${liste[0].id}"]`, { timeout: 15000 });
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });

  it('kan rette og smide en gemt bane ud', async () => {
    const { context, page, errors, f } = await editor('ipad');
    try {
      await trykPaaKnap(page, f, 'gem');
      await trykPaaKnap(page, f, 'tilbage');
      const forste = async () => {
        await page.waitForSelector('.start[data-side="mine"] [data-knap^="bane-egen-"]', { timeout: 15000 });
        await trykPaaKnap(page, f, await page.locator('[data-knap^="bane-egen-"]').first().getAttribute('data-knap'));
      };
      await forste();
      await trykPaaKnap(page, f, 'ret-bane');
      await page.waitForFunction(() => window.aos.editor(), null, { timeout: 15000 });
      await trykPaaKnap(page, f, 'tilbage');
      await forste();
      await trykPaaKnap(page, f, 'slet-bane');
      assert.equal(await page.locator('.start-slet.klar').count(), 1, 'første tryk: skraldespanden er klar');
      await trykPaaKnap(page, f, 'slet-bane');
      await page.waitForSelector('.start[data-side="mine"]', { timeout: 5000 });
      assert.equal(await page.locator('[data-knap^="bane-egen-"]').count(), 0, 'ingen baner tilbage');
      assert.equal(await page.locator('[data-knap="ny-bane"]').count(), 1, 'kortet med penslen er der');
      assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('stjaer:aos:gaest:egne-baner'))), []);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });

  it('er skjult på telefonens forside, men ?editor=1 åbner den stadig', async () => {
    const s = await open(browser, 'telefon', '/');
    try {
      await s.page.waitForSelector('.start [data-knap="album"]', { timeout: 15000 });
      assert.equal(await s.page.locator('[data-knap="mine"]').count(), 0, 'ingen mine baner med penslen');
      assert.equal(await s.page.locator('[data-knap="alle"]').count(), 1, 'de fælles baner er der');
      await s.page.goto(new URL('./?editor=1', s.page.url()).href);
      await s.page.waitForFunction(() => window.aos.editor() && document.querySelector('.editor'), null, { timeout: 15000 });
      await storeKnapperUdenTekst(s.page);
      await screenshot(s.page, 'editor-telefon');
      assert.deepEqual(s.errors, []);
    } finally {
      await s.context.close();
    }
  });
});
