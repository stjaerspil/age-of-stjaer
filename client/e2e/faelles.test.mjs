// Fælles baner (fase 10): et barn deler sin bane gennem portalen, Martin godkender den, og alle kan spille den.
// Portalen er falsk (e2e/falsk-portal.mjs), men svarer som den rigtige (docs/portal-api.md).
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fingre, launch, open, screenshot, ternPunkt, trykPaaKnap } from './helpers.mjs';
import { falskPortal, MARTIN } from './falsk-portal.mjs';

let browser;
before(async () => (browser = await launch()));
after(async () => browser?.close());

const vent = (page, ms = 250) => page.waitForTimeout(ms);
const skovBane = JSON.parse(readFileSync(new URL('../levels/skoven-1-vaelt-borgen.json', import.meta.url), 'utf8'));

/** Spillet ligger under /spil/aos/ på portalens domæne (værten startes med PathBase=/spil/aos). */
const STI = '/spil/aos/';

async function start(size, portal, sti = STI) {
  const s = await open(browser, size, sti, portal.installer);
  await s.page.waitForSelector('.start [data-knap="eventyr"]', { timeout: 20000 });
  return { ...s, f: await fingre(s.page) };
}

/** Den fælles tilbage-pil: ét trin tilbage (banen -> listen -> forsiden). */
async function tilbage(page, gange = 1) {
  for (let i = 0; i < gange; i++) {
    await page.getByTestId('home').click();
    await vent(page, 200);
  }
}

/** Tryk på den første af barnets egne baner i mine baner, så banens side med modstanderne vises. */
async function foersteEgen(page, f) {
  await page.waitForSelector('.start[data-side="mine"] [data-knap^="bane-egen-"]', { timeout: 15000 });
  await trykPaaKnap(page, f, await page.locator('[data-knap^="bane-egen-"]').first().getAttribute('data-knap'));
  await page.waitForSelector('.start[data-side="bane"]', { timeout: 15000 });
}

/** Tegn og gem en bane i editoren (som gæst eller spiller) fra forsiden, og vis banens side. */
async function lavBane(page, f) {
  await trykPaaKnap(page, f, 'mine');
  await trykPaaKnap(page, f, 'ny-bane');
  await page.waitForFunction(() => window.aos.editor() && document.querySelector('.editor'), null, { timeout: 15000 });
  await vent(page, 600);
  await trykPaaKnap(page, f, 'gem');
  await trykPaaKnap(page, f, 'tilbage');
  await foersteEgen(page, f);
}

async function storeKnapperUdenTekst(page) {
  for (const k of await page.locator('.start button:visible').all()) {
    const b = await k.boundingBox();
    assert.ok(b.width >= 64 && b.height >= 64, `${await k.getAttribute('data-knap')}: ${b.width} x ${b.height}`);
  }
}

describe('fælles baner i portalen', () => {
  it('et barn uden login deler sin bane: login, og banen venter på godkendelse', async () => {
    const portal = falskPortal();
    const { context, page, errors, f } = await start('ipad', portal);
    try {
      await lavBane(page, f);
      assert.equal(await page.locator('[data-knap="del-bane"]').count(), 1, 'DEL på banens side');
      await storeKnapperUdenTekst(page);
      await screenshot(page, 'del-knap-ipad');
      // DEL uden login: portalens login, og tilbage til spillet
      await trykPaaKnap(page, f, 'del-bane');
      await page.waitForSelector('.start-status.status-venter', { timeout: 20000 });
      assert.equal(portal.logIndKald, 1);
      assert.deepEqual(portal.tilbage, [STI], 'login sender barnet tilbage til spillets sti');
      assert.deepEqual([...new Set(portal.spilnavne)], ['aos'], 'portalen får spillets navn med i hvert kald');
      assert.equal(portal.indhold.length, 1, 'banen er sendt til portalen');
      const i = portal.indhold[0];
      assert.equal(i.status, 'pending');
      assert.equal(i.type, 'bane');
      assert.match(i.title, /^[A-ZÆØÅ][a-zæøå-]+(, [A-ZÆØÅ][a-zæøå-]+){2}$/, 'titlen er tre figurer på dansk');
      assert.equal(i.data.version, 1);
      assert.equal(i.data.tiled.width, i.data.tiled.height);
      assert.match(i.preview, /^data:image\/png;base64,/);
      assert.ok(Buffer.from(i.preview.split(',')[1], 'base64').length < 200_000, 'billedet er under 200 KB');
      // banen er flyttet fra gæsten til barnets profil, og den kan ikke deles to gange
      const liste = await page.evaluate((id) => [localStorage.getItem('stjaer:aos:gaest:egne-baner'), localStorage.getItem(`stjaer:aos:${id}:egne-baner`)], portal.spiller.id);
      assert.deepEqual(JSON.parse(liste[0] ?? '[]'), []);
      assert.equal(JSON.parse(liste[1]).length, 1);
      assert.equal(await page.locator('[data-knap="del-bane"]').count(), 0);
      await screenshot(page, 'del-venter-ipad');
      // de ventende vises også under de fælles baner (kun for barnet selv), med timeglas
      await tilbage(page, 2);
      await trykPaaKnap(page, f, 'alle');
      assert.equal(await page.locator(`[data-knap="bane-delt-${i.id}"] .start-status.status-venter`).count(), 1);

      // Martin godkender i portalen: banen er godkendt (flueben), og alle kan spille den
      portal.godkend(i.id);
      await page.reload();
      await page.waitForSelector('.start [data-knap="mine"]', { timeout: 20000 });
      await trykPaaKnap(page, f, 'mine');
      await page.waitForSelector('.start-status.status-godkendt', { timeout: 15000 });
      await tilbage(page);
      await trykPaaKnap(page, f, 'alle');
      const kort = `bane-delt-${i.id}`;
      await page.waitForSelector(`[data-knap="${kort}"] .start-skaber`, { timeout: 15000 });
      assert.equal(await page.locator(`[data-knap="${kort}"] .start-status`).count(), 0);
      assert.equal(await page.locator(`[data-knap="${kort}"] .start-titel img`).count(), 3);
      await page.waitForFunction((k) => document.querySelector(`[data-knap="${k}"] .start-billede img`)?.naturalWidth > 0, kort, { timeout: 15000 });
      await screenshot(page, 'faelles-baner-ipad');
      await trykPaaKnap(page, f, kort);
      await screenshot(page, 'faelles-bane-modstander-ipad');
      await trykPaaKnap(page, f, 'spil-normal');
      await page.waitForSelector(`body[data-spil="delt-${i.id}"]`, { timeout: 20000 });
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });

  it('andres godkendte baner kan spilles uden login, og en ødelagt bane startes ikke', async () => {
    const portal = falskPortal();
    const god = portal.laeg({ data: { version: 1, tiled: skovBane }, title: 'Ridder, T-rex' });
    const oedelagt = portal.laeg({ data: { version: 1, tiled: { width: 3, height: 3, layers: 'nej' } }, title: 'Kat' });
    const { context, page, errors, f } = await start('ipad', portal);
    try {
      await trykPaaKnap(page, f, 'alle');
      await page.waitForSelector(`[data-knap="bane-delt-${oedelagt.id}"]`, { timeout: 15000 });
      await trykPaaKnap(page, f, `bane-delt-${oedelagt.id}`);
      await trykPaaKnap(page, f, 'spil-normal');
      await vent(page, 1500);
      assert.equal(await page.evaluate(() => document.body.dataset.spil ?? null), null, 'den ødelagte bane startes ikke');
      assert.ok((await page.evaluate(() => window.aos.lyde())).includes('forkert'));
      // ret en andens bane: den bliver barnets egen, nye bane i editoren
      await tilbage(page);
      await trykPaaKnap(page, f, `bane-delt-${god.id}`);
      await trykPaaKnap(page, f, 'ret-bane');
      await page.waitForFunction((n) => window.aos.editor()?.n === n, skovBane.width, { timeout: 15000 });
      await trykPaaKnap(page, f, 'tilbage');
      await page.waitForSelector('.start[data-side="mine"]', { timeout: 15000 });
      await tilbage(page);
      await trykPaaKnap(page, f, 'alle');
      await trykPaaKnap(page, f, `bane-delt-${god.id}`);
      await trykPaaKnap(page, f, 'spil-let');
      await page.waitForSelector(`body[data-spil="delt-${god.id}"]`, { timeout: 20000 });
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });

  it('Martin (admin) ser de ventende baner og kan prøve dem', async () => {
    const portal = falskPortal({ spiller: MARTIN, admin: true });
    const venter = portal.laeg({ status: 'pending', data: { version: 1, tiled: skovBane }, title: 'Enhjørning' });
    const { context, page, errors, f } = await start('ipad', portal);
    try {
      await trykPaaKnap(page, f, 'alle');
      const kort = `bane-delt-${venter.id}`;
      await page.waitForSelector(`[data-knap="${kort}"] .start-status.status-venter`, { timeout: 15000 });
      await screenshot(page, 'martin-ventende-ipad');
      await trykPaaKnap(page, f, kort);
      await trykPaaKnap(page, f, 'spil-svaer');
      await page.waitForSelector(`body[data-spil="delt-${venter.id}"]`, { timeout: 20000 });
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });

  it('en ændret kladde forsvinder ikke, når barnet retter en anden bane', async () => {
    const portal = falskPortal();
    const { context, page, errors, f } = await start('ipad', portal);
    try {
      await lavBane(page, f);
      // penslen åbner kladden: tegn lidt vand, og gå tilbage uden at gemme
      await tilbage(page);
      await trykPaaKnap(page, f, 'ny-bane');
      await page.waitForFunction(() => window.aos.editor() && document.querySelector('.editor'), null, { timeout: 15000 });
      await vent(page, 600);
      await trykPaaKnap(page, f, 'mal-vand');
      const borg = (await page.evaluate(() => window.aos.editor())).ting[0];
      const fra = await ternPunkt(page, borg.kol + 4, borg.raek - 6);
      const til = await ternPunkt(page, borg.kol + 12, borg.raek - 6);
      await f.bevaeg([[fra.x, fra.y]], [[til.x, til.y]], 16);
      await trykPaaKnap(page, f, 'tilbage');
      // ret den gemte bane: kladden gemmes først som en ny bane
      await foersteEgen(page, f);
      await trykPaaKnap(page, f, 'ret-bane');
      await page.waitForFunction(() => window.aos.editor(), null, { timeout: 15000 });
      const liste = await page.evaluate(() => JSON.parse(localStorage.getItem('stjaer:aos:gaest:egne-baner')));
      assert.equal(liste.length, 2, 'kladden er gemt som en ny bane');
      await trykPaaKnap(page, f, 'tilbage');
      await page.waitForSelector('.start[data-side="mine"]', { timeout: 15000 });
      assert.equal(await page.locator('[data-knap^="bane-egen-"]').count(), 2);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });

  it('virker på en telefon på langs', async () => {
    const portal = falskPortal();
    portal.laeg({ data: { version: 1, tiled: skovBane }, title: 'Ridder' });
    const { context, page, errors, f } = await start('telefon', portal);
    try {
      await trykPaaKnap(page, f, 'alle');
      await page.waitForSelector('.start-skaber', { timeout: 15000 });
      await storeKnapperUdenTekst(page);
      await screenshot(page, 'faelles-baner-telefon');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });
});
