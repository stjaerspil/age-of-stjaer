import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fingre, launch, open, screenshot, spilNu, ternPunkt, trykPaaKnap, trykPaaTern } from './helpers.mjs';

let browser;
before(async () => (browser = await launch()));
after(async () => browser?.close());

const spol = (page, s) => page.evaluate((x) => window.aos.spol(x), s);
const skygge = (page) => page.evaluate(() => window.aos.skygge());

async function bane(size, navn) {
  const s = await open(browser, size, `/?bane=${navn}`);
  await s.page.waitForSelector(`body[data-spil="${navn}"]`, { timeout: 15000 });
  await s.page.waitForTimeout(400);
  const st = await spilNu(s.page);
  return { ...s, f: await fingre(s.page), borg: st.bygninger.find((b) => b.navn === 'borg') };
}

describe('byggeri med fingeren på iPad', () => {
  it('byggemenuen viser bygningerne som billeder med pris, uden tekst, og knapperne er store', async () => {
    const { context, page, f, errors } = await bane('ipad', 'skoven-sandkasse');
    try {
      await trykPaaKnap(page, f, 'byg');
      const knapper = await page.locator('[data-knap^="byg-"]:visible').all();
      assert.ok(knapper.length >= 6, 'hus, kaserne, mur, tårn, det låste trin og tilbage');
      for (const k of knapper) {
        const b = await k.boundingBox();
        assert.ok(b.width >= 64 && b.height >= 64);
        assert.match((await k.innerText()).replace(/\s+/g, ''), /^[0-9]*$/, 'kun tal (prisen)');
      }
      await screenshot(page, 'byg-menu-ipad');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });

  it('skyggen er grøn på græs og rød på borgen, og hammeren bygger huset', async () => {
    const { context, page, f, errors, borg } = await bane('ipad', 'skoven-sandkasse');
    try {
      await trykPaaKnap(page, f, 'byg');
      await trykPaaKnap(page, f, 'byg-hus');
      // Træk skyggen hen over borgen: rød.
      const over = await ternPunkt(page, borg.kol, borg.raek);
      const fri = await ternPunkt(page, borg.kol + 4, borg.raek + 1);
      await f.bevaeg([[over.x, over.y]], [[over.x + 2, over.y + 1]], 2).catch(() => {});
      // Hammeren er grå, og et tryk på den bygger intet oven på borgen.
      await trykPaaKnap(page, f, 'hammer');
      let s = await spilNu(page);
      assert.equal(s.bygninger.filter((b) => b.navn === 'hus').length, 0, 'intet hus oven på borgen');
      assert.ok(await page.locator('[data-knap="hammer"].off').isVisible(), 'grå hammer');
      const sk = await skygge(page);
      assert.equal(sk.navn, 'hus');
      assert.equal(sk.grunde[0].ok, false, 'rød skygge');
      await screenshot(page, 'byg-roed-skygge-ipad');
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: fri.x, y: fri.y, id: 0 }] });
      await page.waitForTimeout(150);
      assert.equal((await skygge(page)).grunde[0].ok, true, 'grøn skygge mens fingeren er nede');
      await screenshot(page, 'byg-groen-skygge-ipad');
      assert.equal(await page.locator('[data-knap="hammer"]').isVisible(), false, 'ingen hammer, mens fingeren flytter skyggen');
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.waitForTimeout(200);
      s = await spilNu(page);
      assert.equal(s.bygninger.filter((b) => b.navn === 'hus').length, 0, 'fingeren alene bygger ikke');
      await page.locator('[data-knap="hammer"]').waitFor({ state: 'visible', timeout: 20000 });
      const hammer = await page.locator('[data-knap="hammer"]').boundingBox();
      assert.ok(hammer.width >= 64 && hammer.height >= 64, 'hammeren er stor nok');
      await screenshot(page, 'byg-hammer-ipad');
      await trykPaaKnap(page, f, 'hammer');
      s = await spilNu(page);
      const hus = s.bygninger.find((b) => b.navn === 'hus');
      assert.ok(hus, 'huset er lagt');
      assert.deepEqual([hus.kol, hus.raek], [borg.kol + 4, borg.raek + 1]);
      await spol(page, 30);
      assert.equal((await spilNu(page)).bygninger.find((b) => b.id === hus.id).faerdig, true, 'en arbejder byggede det');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });

  it('en mur trækkes med én finger, og to fingre flytter kortet uden at bygge', async () => {
    const { context, page, f, errors, borg } = await bane('ipad', 'skoven-sandkasse');
    try {
      await trykPaaKnap(page, f, 'byg');
      await trykPaaKnap(page, f, 'byg-mur');
      const a = await ternPunkt(page, borg.kol - 3, borg.raek + 4);
      const b = await ternPunkt(page, borg.kol + 4, borg.raek + 4);
      await f.bevaeg([[a.x, a.y]], [[b.x, b.y]], 12);
      await page.waitForTimeout(200);
      let s = await spilNu(page);
      assert.equal(s.bygninger.filter((x) => x.navn === 'mur').length, 0, 'intet bygget før hammeren');
      assert.equal((await skygge(page)).grunde.length, 8, 'skyggen ligger der stadig');
      await trykPaaKnap(page, f, 'hammer');
      s = await spilNu(page);
      const mure = s.bygninger.filter((x) => x.navn === 'mur');
      assert.equal(mure.length, 8, 'otte stykker mur');
      assert.ok(mure.every((m) => m.raek === borg.raek + 4));
      // To fingre: kortet flyttes, intet bygges.
      const foer = await page.evaluate(() => window.aos.status());
      const m = await ternPunkt(page, borg.kol + 2, borg.raek - 4);
      await f.bevaeg([[m.x - 60, m.y], [m.x + 60, m.y]], [[m.x - 260, m.y + 40], [m.x - 140, m.y + 40]]);
      const efter = await page.evaluate(() => window.aos.status());
      assert.ok(Math.abs(efter.x - foer.x) > 100, 'kortet flyttede sig');
      s = await spilNu(page);
      assert.equal(s.bygninger.filter((x) => x.navn === 'mur').length, 8, 'ingen ny mur');
      await spol(page, 60);
      await screenshot(page, 'byg-mur-ipad');
      assert.ok((await spilNu(page)).bygninger.filter((x) => x.navn === 'mur').every((x) => x.faerdig), 'muren er bygget');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });

  it('en voldgrav trækkes på samme måde, og en bygning kan fjernes med skraldespanden', async () => {
    const { context, page, f, errors, borg } = await bane('ipad', 'skoven-sandkasse');
    try {
      // Trappen: voldgraven åbner, når kasernen står.
      await page.evaluate(([k, r]) => window.aos.saet('kaserne', 0, k, r), [borg.kol - 4, borg.raek + 4]);
      await trykPaaKnap(page, f, 'byg');
      await trykPaaKnap(page, f, 'byg-voldgrav');
      const a = await ternPunkt(page, borg.kol + 5, borg.raek - 2);
      const b = await ternPunkt(page, borg.kol + 5, borg.raek + 3);
      await f.bevaeg([[a.x, a.y]], [[b.x, b.y]], 10);
      await trykPaaKnap(page, f, 'hammer');
      assert.equal((await spilNu(page)).bygninger.filter((x) => x.navn === 'voldgrav').length, 6);
      await spol(page, 60);
      await trykPaaKnap(page, f, 'byg-tilbage');
      await trykPaaTern(page, f, borg.kol + 5, borg.raek);
      assert.ok((await spilNu(page)).valgtBygning, 'voldgraven er valgt');
      await screenshot(page, 'byg-voldgrav-ipad');
      await trykPaaKnap(page, f, 'fjern');
      await spol(page, 0.2);
      assert.equal((await spilNu(page)).bygninger.filter((x) => x.navn === 'voldgrav').length, 5);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });
});

describe('en hel bane kun med fingre', () => {
  // Alt, spilleren gør, sker med fingre. For at testen ikke tager en halv time, spoles tiden frem,
  // og spillet får ekstra træ og guld (window.aos.giv), i stedet for at vente på arbejderne.
  it('vælt borgen: huse, kaserne, riddere og angreb, til banen er vundet', async () => {
    const { context, page, f, errors, borg } = await bane('ipad', 'skoven-1-vaelt-borgen');
    try {
      await page.evaluate(() => window.aos.giv(1000, 2000));
      const byg = async (navn, kol, raek) => {
        await trykPaaKnap(page, f, 'byg');
        await trykPaaKnap(page, f, `byg-${navn}`);
        await trykPaaTern(page, f, kol, raek);
        await trykPaaKnap(page, f, 'hammer');
        await trykPaaKnap(page, f, 'byg-tilbage');
      };
      await byg('kaserne', borg.kol + 4, borg.raek - 1);
      await byg('hus', borg.kol + 4, borg.raek + 3);
      await byg('hus', borg.kol + 6, borg.raek + 3);
      await byg('hus', borg.kol + 8, borg.raek + 3);
      await spol(page, 60);
      const kaserne = (await spilNu(page)).bygninger.find((b) => b.navn === 'kaserne');
      assert.ok(kaserne?.faerdig, 'kasernen er bygget');

      // Riddere i kasernen, fem ad gangen.
      for (let i = 0; i < 4 && (await spilNu(page)).figurer.filter((x) => x.navn === 'ridder').length < 14; i++) {
        for (const [dk, dr] of [[1, 1], [0, 0], [1, 0], [0, 1]]) {
          await trykPaaTern(page, f, kaserne.kol + dk, kaserne.raek + dr);
          if ((await spilNu(page)).valgtBygning === kaserne.id) break;
        }
        assert.equal((await spilNu(page)).valgtBygning, kaserne.id, 'kasernen er valgt');
        for (let k = 0; k < 5; k++) await trykPaaKnap(page, f, 'laver-ridder');
        await trykPaaKnap(page, f, 'tilbage');
        await spol(page, 60);
      }
      assert.ok((await spilNu(page)).figurer.filter((x) => x.navn === 'ridder').length >= 12, 'en stor hær');
      await screenshot(page, 'hel-bane-haer-ipad');

      // ALLE, og et tryk på fjendens borg. Kortet trækkes derhen med fingeren.
      await trykPaaKnap(page, f, 'alle');
      const fjende = (await spilNu(page)).bygninger.find((b) => b.navn === 'fjendeborg');
      const box = await page.locator('#game canvas').boundingBox();
      for (let i = 0; i < 15; i++) {
        const p = await ternPunkt(page, fjende.kol + 1, fjende.raek + 1);
        if (p.x > box.x + 80 && p.x < box.x + box.width - 80 && p.y > box.y + 120 && p.y < box.y + box.height - 160) break;
        const mx = box.x + box.width / 2;
        const my = box.y + box.height / 2;
        await f.bevaeg([[mx, my]], [[mx - Math.max(-300, Math.min(300, p.x - mx)), my - Math.max(-200, Math.min(200, p.y - my))]]);
      }
      await trykPaaTern(page, f, fjende.kol + 1, fjende.raek + 1);
      assert.ok((await spilNu(page)).figurer.filter((x) => x.navn === 'ridder').every((x) => x.ordre === 'angrib'), 'hæren angriber');
      await screenshot(page, 'hel-bane-angreb-ipad');
      for (let i = 0; i < 20 && (await spilNu(page)).resultat === 'igang'; i++) {
        await spol(page, 20);
        const st = await spilNu(page);
        if (st.figurer.some((x) => x.navn === 'ridder' && x.ordre === 'hvil')) {
          await trykPaaKnap(page, f, 'alle');
          await trykPaaTern(page, f, fjende.kol + 1, fjende.raek + 1);
        }
      }
      assert.equal((await spilNu(page)).resultat, 'vundet');
      await page.waitForSelector('.bagtaeppe[data-resultat="vundet"]');
      await screenshot(page, 'hel-bane-vundet-ipad');
      // sejren giver stjerner (normal: to), og der er intet gemt spil (banen er slut)
      const frem = await page.evaluate(() => JSON.parse(localStorage.getItem('stjaer:aos:gaest:fremskridt')));
      assert.equal(frem.stjerner['skoven-1-vaelt-borgen'], 2);
      assert.equal(await page.evaluate(() => localStorage.getItem('stjaer:aos:gaest:gemt-spil')), null);
      assert.equal(await page.locator('.bagtaeppe .stjerner img[src*="ico-stjerne.svg"]').count(), 2, 'to fyldte stjerner');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });
});
