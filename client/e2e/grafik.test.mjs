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

/** Antal klart blå punkter (borgens tage og flag) i et skærmbillede af spillets lærred. */
async function blaaPunkter(page) {
  const png = (await page.locator('#game canvas').screenshot()).toString('base64');
  return page.evaluate(async (data) => {
    const b = new Image();
    b.src = 'data:image/png;base64,' + data;
    await b.decode();
    const c = document.createElement('canvas');
    c.width = b.width;
    c.height = b.height;
    const x = c.getContext('2d');
    x.drawImage(b, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 2] > 180 && d[i] < 90 && d[i + 1] < 150) n++;
    return n;
  }, png);
}

describe('grafikstilen i spillet', () => {
  it('borgen, arbejderen og skoven tegnes med den endelige grafik, skarpt ved alle zoom og uden CSP-brud', async () => {
    const { context, page, errors } = await open(browser, 'ipad', `/?bane=${BANE}`);
    try {
      await page.waitForSelector(`body[data-spil="${BANE}"]`, { timeout: 15000 });
      const g = await page.evaluate(() => window.aos.grafik());
      for (const navn of ['bygninger/borg/borg', 'figurer/arbejder/staa', 'figurer/arbejder/gaa-3', 'landskaber/skoven/fyr', 'landskaber/skoven/jord-graes-0']) {
        assert.ok(g.endelige.includes(navn), `${navn} ligger på billedarket`);
      }
      // Hvert billedark skal kunne være på grafikkortet i en iPad (højst 4096 x 4096) og være en potens af 2 (mipmaps).
      assert.ok(g.ark.length >= 2, 'landskabet på ét ark, bygninger og figurer på de næste');
      for (const a of g.ark) {
        assert.ok(a.bredde <= 4096 && a.hoejde <= 4096, `${a.navn} ${a.bredde} x ${a.hoejde}`);
        assert.equal(a.bredde & (a.bredde - 1), 0);
        assert.equal(a.hoejde & (a.hoejde - 1), 0);
      }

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

  it('fase 6: alle bygninger i endelig stil, og mure og voldgrave sætter sig sammen med naboerne', async () => {
    const { context, page, errors } = await open(browser, 'ipad', '/?bane=skoven-sandkasse');
    try {
      await page.waitForSelector('body[data-spil="skoven-sandkasse"]', { timeout: 15000 });
      const borg = (await page.evaluate(() => window.aos.spil())).bygninger.find((b) => b.navn === 'borg');
      const sat = await page.evaluate(({ k, r }) => {
        const ud = {};
        const saet = (n, h, dk, dr) => (ud[`${n}:${dk}:${dr}`] = window.aos.saet(n, h, k + dk, r + dr));
        saet('hus', 0, 3, 0);
        saet('hus', 0, 3, 1);
        saet('taarn', 0, 4, -2);
        saet('taarn', 1, 5, -2);
        saet('moelle', 0, -3, 2);
        saet('kaserne', 0, 0, 3);
        saet('fjendeport', 1, 5, 2);
        // en mur med et hjørne og en T, og en voldgrav med et hjørne
        for (let i = 0; i < 5; i++) saet('mur', 0, -4 + i, -3);
        for (let i = 1; i < 4; i++) saet('mur', 0, -4, -3 + i);
        saet('mur', 0, -2, -2);
        for (let i = 0; i < 4; i++) saet('voldgrav', 0, -4 + i, 6);
        for (let i = 1; i < 3; i++) saet('voldgrav', 0, -4, 6 - i);
        return ud;
      }, { k: borg.kol, r: borg.raek });
      for (const [n, id] of Object.entries(sat)) assert.ok(id !== null, `${n} kunne sættes`);

      const g = await page.evaluate(() => window.aos.grafik());
      for (const navn of ['hus/hus', 'taarn/taarn', 'taarn/taarn-fjende', 'moelle/moelle', 'kaserne/kaserne', 'fjendeport/fjendeport', 'mur/mur', 'mur/mur-nv-sv', 'voldgrav/voldgrav']) {
        assert.ok(g.endelige.includes(`bygninger/${navn}`), `${navn} ligger på et billedark`);
      }
      await page.evaluate(() => window.aos.zoom(1.3));
      await page.waitForTimeout(500);
      await screenshot(page, 'fase6-bygninger-ipad');
      await page.evaluate(() => window.aos.zoom(2));
      await page.waitForTimeout(500);
      await screenshot(page, 'fase6-bygninger-ipad-zoom-2');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });

  it('fase 6: ridder, bueskytte, fjenderidder og trold i endelig stil, mens de går og slås', async () => {
    const { context, page, errors } = await open(browser, 'ipad', '/?bane=skoven-sandkasse');
    try {
      await page.waitForSelector('body[data-spil="skoven-sandkasse"]', { timeout: 15000 });
      const borg = (await page.evaluate(() => window.aos.spil())).bygninger.find((b) => b.navn === 'borg');
      const ids = await page.evaluate(({ k, r }) => {
        const ud = [];
        for (const [n, h, dk, dr] of [['ridder', 0, 3, -1], ['ridder', 0, 3, 0], ['bueskytte', 0, 2, 2], ['bueskytte', 0, 3, 2], ['fjenderidder', 1, 6, -1], ['fjenderidder', 1, 6, 1], ['trold', 1, 7, 0]]) {
          ud.push(window.aos.skab(n, h, k + dk, r + dr));
        }
        return ud;
      }, { k: borg.kol, r: borg.raek });
      for (const id of ids) assert.ok(id !== null, 'figuren kunne skabes');
      const g = await page.evaluate(() => window.aos.grafik());
      for (const navn of ['ridder', 'bueskytte', 'fjenderidder', 'trold']) {
        for (const fil of ['staa', 'gaa-0', 'gaa-3', 'slaa-0', 'slaa-1']) assert.ok(g.endelige.includes(`figurer/${navn}/${fil}`), `${navn}/${fil}`);
      }
      await page.evaluate(() => window.aos.zoom(2));
      await page.evaluate(() => window.aos.spol(1.5));
      await page.waitForTimeout(400);
      await screenshot(page, 'fase6-figurer-ipad-zoom-2');
      await page.evaluate(() => window.aos.spol(1.5));
      await page.waitForTimeout(400);
      await screenshot(page, 'fase6-figurer-ipad-kamp');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });
  it('fase 6d: dinoreden laver triceratops, T-rex og flyveøgle, og de går og slås', async () => {
    const { context, page, errors } = await open(browser, 'ipad', '/?bane=skoven-sandkasse');
    try {
      await page.waitForSelector('body[data-spil="skoven-sandkasse"]', { timeout: 15000 });
      const borg = (await page.evaluate(() => window.aos.spil())).bygninger.find((b) => b.navn === 'borg');
      const k = borg.kol, r = borg.raek;
      const rede = await page.evaluate(([k, r]) => window.aos.saet('dinorede', 0, k + 3, r - 3), [k, r]);
      assert.ok(rede !== null, 'dinoreden kunne sættes');
      const ids = await page.evaluate(([k, r]) => {
        const ud = [];
        for (const [n, h, dk, dr] of [['triceratops', 0, 4, 0], ['trex', 0, 4, 2], ['flyveoegle', 0, 3, 3], ['fjenderidder', 1, 7, 0], ['trold', 1, 7, 2]]) {
          ud.push(window.aos.skab(n, h, k + dk, r + dr));
        }
        return ud;
      }, [k, r]);
      for (const id of ids) assert.ok(id !== null, 'figuren kunne skabes');
      const g = await page.evaluate(() => window.aos.grafik());
      assert.ok(g.endelige.includes('bygninger/dinorede/dinorede'));
      for (const navn of ['triceratops', 'trex', 'flyveoegle']) {
        for (const fil of ['staa', 'gaa-0', 'gaa-1', 'gaa-2', 'gaa-3', 'slaa-0', 'slaa-1']) assert.ok(g.endelige.includes(`figurer/${navn}/${fil}`), `${navn}/${fil}`);
      }
      // vælg reden med fingeren: strimlen viser de tre dinosaurer
      const f = await fingre(page);
      await trykPaaTern(page, f, k + 4, r - 2);
      for (const navn of ['triceratops', 'trex', 'flyveoegle']) await page.waitForSelector(`[data-knap="laver-${navn}"]`, { state: 'visible', timeout: 20000 });
      await page.evaluate(() => window.aos.zoom(2));
      await page.waitForTimeout(400);
      await screenshot(page, 'fase6d-dinorede-ipad');
      await page.evaluate(() => window.aos.spol(2));
      await page.waitForTimeout(400);
      await screenshot(page, 'fase6d-dinosaurer-ipad-kamp');
      // dinosaurerne har kæmpet: fjenden har mistet liv eller er væk
      const efter = await page.evaluate(() => window.aos.spil());
      const fjender = efter.figurer.filter((x) => x.hold === 1);
      assert.ok(fjender.length < 2 || fjender.some((x) => x.liv < x.maksLiv), 'fjenderne er ikke blevet ramt');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });
  it('fase 6e: troldmandstårn, dyrehospital, troldmand og enhjørning, mens de går og slås', async () => {
    const { context, page, errors } = await open(browser, 'ipad', '/?bane=skoven-sandkasse');
    try {
      await page.waitForSelector('body[data-spil="skoven-sandkasse"]', { timeout: 15000 });
      const borg = (await page.evaluate(() => window.aos.spil())).bygninger.find((b) => b.navn === 'borg');
      const k = borg.kol, r = borg.raek;
      const sat = await page.evaluate(([k, r]) => [window.aos.saet('dyrehospital', 0, k + 3, r - 3), window.aos.saet('troldmandstaarn', 0, k - 1, r + 4)], [k, r]);
      for (const id of sat) assert.ok(id !== null, 'bygningen kunne sættes');
      const ids = await page.evaluate(([k, r]) => {
        const ud = [];
        for (const [n, h, dk, dr] of [['troldmand', 0, 4, 0], ['enhjoerning', 0, 3, 2], ['fjenderidder', 1, 7, 0], ['trold', 1, 7, 2]]) {
          ud.push(window.aos.skab(n, h, k + dk, r + dr));
        }
        return ud;
      }, [k, r]);
      for (const id of ids) assert.ok(id !== null, 'figuren kunne skabes');
      const g = await page.evaluate(() => window.aos.grafik());
      for (const navn of ['troldmandstaarn', 'dyrehospital']) assert.ok(g.endelige.includes(`bygninger/${navn}/${navn}`), navn);
      for (const navn of ['troldmand', 'enhjoerning']) {
        for (const fil of ['staa', 'gaa-0', 'gaa-1', 'gaa-2', 'gaa-3', 'slaa-0', 'slaa-1']) assert.ok(g.endelige.includes(`figurer/${navn}/${fil}`), `${navn}/${fil}`);
      }
      // vælg hospitalet med fingeren: strimlen viser enhjørningen
      const f = await fingre(page);
      await trykPaaTern(page, f, k + 4, r - 2);
      await page.waitForSelector('[data-knap="laver-enhjoerning"]', { state: 'visible', timeout: 20000 });
      await page.evaluate(() => window.aos.zoom(2));
      await page.waitForTimeout(400);
      await screenshot(page, 'fase6e-magi-ipad');
      await page.evaluate(() => window.aos.spol(2));
      await page.waitForTimeout(400);
      await screenshot(page, 'fase6e-magi-ipad-kamp');
      const efter = await page.evaluate(() => window.aos.spil());
      // kun troldmanden kan ramme her (tårnet står for langt væk), så en ramt fjende viser, at han skyder
      const fjender = efter.figurer.filter((x) => x.hold === 1);
      assert.ok(fjender.length < 2 || fjender.some((x) => x.liv < x.maksLiv), 'troldmanden har ikke ramt');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });
  it('fase 6f: dyrehulen med elefant, drage, abe og ørn, mens de går og slås', async () => {
    const { context, page, errors } = await open(browser, 'ipad', '/?bane=skoven-sandkasse');
    try {
      await page.waitForSelector('body[data-spil="skoven-sandkasse"]', { timeout: 15000 });
      const borg = (await page.evaluate(() => window.aos.spil())).bygninger.find((b) => b.navn === 'borg');
      const k = borg.kol, r = borg.raek;
      const hule = await page.evaluate(([k, r]) => window.aos.saet('dyrehule', 0, k + 3, r - 3), [k, r]);
      assert.ok(hule !== null, 'dyrehulen kunne sættes');
      const ids = await page.evaluate(([k, r]) => {
        const ud = [];
        for (const [n, h, dk, dr] of [['elefant', 0, 4, 0], ['drage', 0, 3, 2], ['abe', 0, 4, 3], ['oern', 0, 5, 2], ['fjenderidder', 1, 7, 0], ['trold', 1, 7, 2]]) {
          ud.push(window.aos.skab(n, h, k + dk, r + dr));
        }
        return ud;
      }, [k, r]);
      for (const id of ids) assert.ok(id !== null, 'figuren kunne skabes');
      const g = await page.evaluate(() => window.aos.grafik());
      assert.ok(g.endelige.includes('bygninger/dyrehule/dyrehule'));
      for (const navn of ['elefant', 'drage', 'abe', 'oern']) {
        for (const fil of ['staa', 'gaa-0', 'gaa-1', 'gaa-2', 'gaa-3', 'slaa-0', 'slaa-1']) assert.ok(g.endelige.includes(`figurer/${navn}/${fil}`), `${navn}/${fil}`);
      }
      // vælg hulen med fingeren: strimlen viser de fire dyr
      const f = await fingre(page);
      await trykPaaTern(page, f, k + 4, r - 2);
      for (const navn of ['elefant', 'drage', 'abe', 'oern']) await page.waitForSelector(`[data-knap="laver-${navn}"]`, { state: 'visible', timeout: 20000 });
      await page.evaluate(() => window.aos.zoom(2));
      await page.waitForTimeout(400);
      await screenshot(page, 'fase6f-dyrehule-ipad');
      await page.evaluate(() => window.aos.spol(2));
      await page.waitForTimeout(400);
      await screenshot(page, 'fase6f-dyrehule-ipad-kamp');
      const efter = await page.evaluate(() => window.aos.spil());
      const fjender = efter.figurer.filter((x) => x.hold === 1);
      assert.ok(fjender.length < 2 || fjender.some((x) => x.liv < x.maksLiv), 'fjenderne er ikke blevet ramt');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });
  it('fase 6h: værksted med katapult og kanontårn, mens de skyder', async () => {
    const { context, page, errors } = await open(browser, 'ipad', '/?bane=skoven-sandkasse');
    try {
      await page.waitForSelector('body[data-spil="skoven-sandkasse"]', { timeout: 15000 });
      const borg = (await page.evaluate(() => window.aos.spil())).bygninger.find((b) => b.navn === 'borg');
      const k = borg.kol, r = borg.raek;
      const ids = await page.evaluate(([k, r]) => [
        window.aos.saet('vaerksted', 0, k + 3, r - 3),
        window.aos.saet('kanontaarn', 0, k + 4, r + 1),
        window.aos.skab('katapult', 0, k - 2, r + 5),
        window.aos.skab('trold', 1, k + 8, r + 1),
        window.aos.skab('trold', 1, k + 8, r + 2),
      ], [k, r]);
      for (const id of ids) assert.ok(id !== null, 'kunne sættes');
      const g = await page.evaluate(() => window.aos.grafik());
      for (const n of ['bygninger/vaerksted/vaerksted', 'bygninger/kanontaarn/kanontaarn']) assert.ok(g.endelige.includes(n), n);
      for (const fil of ['staa', 'gaa-0', 'gaa-1', 'gaa-2', 'gaa-3', 'slaa-0', 'slaa-1']) assert.ok(g.endelige.includes(`figurer/katapult/${fil}`), fil);
      // vælg værkstedet med fingeren: strimlen viser katapulten
      const f = await fingre(page);
      await trykPaaTern(page, f, k + 4, r - 2);
      await page.waitForSelector('[data-knap="laver-katapult"]', { state: 'visible', timeout: 20000 });
      await page.evaluate(() => window.aos.zoom(2));
      await page.waitForTimeout(400);
      await screenshot(page, 'fase6h-vaerksted-ipad');
      await page.evaluate(() => window.aos.spol(2));
      await page.waitForTimeout(400);
      await screenshot(page, 'fase6h-kanontaarn-ipad-kamp');
      const efter = await page.evaluate(() => window.aos.spil());
      const fjender = efter.figurer.filter((x) => x.hold === 1);
      // katapulten står for langt væk til at skyde: kun kanontårnet kan ramme, og én kugle rammer begge trolde
      assert.equal(fjender.length, 2, 'begge trolde lever stadig');
      assert.ok(fjender.every((x) => x.liv < x.maksLiv), 'kuglen har ikke ramt begge trolde');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });
  it('fase 6i: kattecaféen og katten, som en trold stopper op og klapper', async () => {
    const { context, page, errors } = await open(browser, 'ipad', '/?bane=skoven-sandkasse');
    try {
      await page.waitForSelector('body[data-spil="skoven-sandkasse"]', { timeout: 15000 });
      const borg = (await page.evaluate(() => window.aos.spil())).bygninger.find((b) => b.navn === 'borg');
      const k = borg.kol, r = borg.raek;
      assert.ok((await page.evaluate(([k, r]) => window.aos.saet('kattecafe', 0, k + 3, r - 3), [k, r])) !== null);
      const g = await page.evaluate(() => window.aos.grafik());
      assert.ok(g.endelige.includes('bygninger/kattecafe/kattecafe'));
      for (const fil of ['staa', 'gaa-0', 'gaa-1', 'gaa-2', 'gaa-3', 'slaa-0', 'slaa-1']) assert.ok(g.endelige.includes(`figurer/kat/${fil}`), fil);
      // vælg caféen med fingeren: strimlen viser katten
      const f = await fingre(page);
      await trykPaaTern(page, f, k + 4, r - 2);
      await page.waitForSelector('[data-knap="laver-kat"]', { state: 'visible', timeout: 20000 });
      await page.evaluate(() => window.aos.zoom(2));
      // katten og trolden sættes først nu og i samme kald som et sekunds spil, så den langsomme CI ikke
      // når at lade de fire sekunders klappen gå, før der tjekkes
      const s = await page.evaluate(([k, r]) => {
        const kat = window.aos.skab('kat', 0, k + 5, r + 1);
        const trold = window.aos.skab('trold', 1, k + 6, r + 1);
        window.aos.spol(1);
        const fig = window.aos.spil().figurer;
        return { kat: fig.find((x) => x.id === kat), trold: fig.find((x) => x.id === trold) };
      }, [k, r]);
      assert.ok(s.kat && s.kat.liv === s.kat.maksLiv, 'katten er blevet slået');
      assert.ok(s.trold && s.trold.stille, 'trolden klapper ikke katten');
      await screenshot(page, 'fase6i-kattecafe-ipad');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });
  it('fase 6j: pindsvin og pingvin fra dyrehulen, mens de ruller og glider', async () => {
    const { context, page, errors } = await open(browser, 'ipad', '/?bane=skoven-sandkasse');
    try {
      await page.waitForSelector('body[data-spil="skoven-sandkasse"]', { timeout: 15000 });
      const borg = (await page.evaluate(() => window.aos.spil())).bygninger.find((b) => b.navn === 'borg');
      const k = borg.kol, r = borg.raek;
      assert.ok((await page.evaluate(([k, r]) => window.aos.saet('dyrehule', 0, k + 3, r - 3), [k, r])) !== null);
      const g = await page.evaluate(() => window.aos.grafik());
      for (const navn of ['pindsvin', 'pingvin']) {
        for (const fil of ['staa', 'gaa-0', 'gaa-1', 'gaa-2', 'gaa-3', 'slaa-0', 'slaa-1']) assert.ok(g.endelige.includes(`figurer/${navn}/${fil}`), `${navn}/${fil}`);
      }
      // vælg hulen med fingeren: strimlen viser alle seks dyr, også pindsvinet og pingvinen
      const f = await fingre(page);
      await trykPaaTern(page, f, k + 4, r - 2);
      for (const navn of ['elefant', 'drage', 'abe', 'oern', 'pindsvin', 'pingvin']) await page.waitForSelector(`[data-knap="laver-${navn}"]`, { state: 'visible', timeout: 20000 });
      for (const navn of ['pindsvin', 'pingvin']) {
        const kasse = await page.locator(`[data-knap="laver-${navn}"]`).boundingBox();
        assert.ok(kasse.x >= 0 && kasse.x + kasse.width <= 1080 && kasse.width >= 64, `knappen ${navn} er på skærmen og stor nok`);
      }
      await page.evaluate(() => window.aos.zoom(2));
      // pindsvinet ruller mod trolden, pingvinen glider ved siden af; i samme kald, så CI ikke når at køre for langt
      // de går selv efter trolden: pindsvinet ruller, pingvinen glider
      const s = await page.evaluate(([k, r]) => {
        const ids = [window.aos.skab('pindsvin', 0, k + 3, r + 1), window.aos.skab('pingvin', 0, k + 3, r + 3), window.aos.skab('trold', 1, k + 8, r + 2)];
        window.aos.spol(0.6);
        const midt = window.aos.spil().figurer;
        window.aos.spol(4);
        return { ids, midt, slut: window.aos.spil().figurer };
      }, [k, r]);
      for (const id of s.ids) assert.ok(id !== null, 'kunne skabes');
      const [pid, gid, tid] = s.ids;
      const foer = (id) => s.midt.find((x) => x.id === id);
      assert.ok(foer(pid).x > k + 3.5 || foer(pid).y !== r + 1.5, 'pindsvinet ruller ikke');
      assert.ok(foer(gid).x > k + 3.5 || foer(gid).y !== r + 3.5, 'pingvinen glider ikke');
      const trold = s.slut.find((x) => x.id === tid);
      assert.ok(!trold || trold.liv < trold.maksLiv, 'trolden er ikke ramt');
      await screenshot(page, 'fase6j-pindsvin-pingvin-ipad');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });
  it('fase 6k: bistadet jager en trold væk', async () => {
    const { context, page, errors } = await open(browser, 'ipad', '/?bane=skoven-sandkasse');
    try {
      await page.waitForSelector('body[data-spil="skoven-sandkasse"]', { timeout: 15000 });
      const borg = (await page.evaluate(() => window.aos.spil())).bygninger.find((b) => b.navn === 'borg');
      const k = borg.kol, r = borg.raek;
      const g = await page.evaluate(() => window.aos.grafik());
      assert.ok(g.endelige.includes('bygninger/bistade/bistade'));
      await page.evaluate(() => window.aos.zoom(2));
      // trolden sættes tæt på stadet; i samme kald spilles lidt, så CI ikke når at køre for langt
      const s = await page.evaluate(([k, r]) => {
        // langt fra borgen, så kun bierne kan stikke trolden
        const stade = window.aos.saet('bistade', 0, k + 9, r + 1);
        const trold = window.aos.skab('trold', 1, k + 11, r + 1);
        window.aos.spol(1.5);
        return { stade, trold: window.aos.spil().figurer.find((x) => x.id === trold) };
      }, [k, r]);
      assert.ok(s.stade !== null && s.trold, 'kunne sættes');
      assert.ok(s.trold.liv < s.trold.maksLiv, 'trolden er ikke stukket');
      assert.ok(s.trold.x > k + 11.5, 'trolden løber ikke væk fra stadet');
      await screenshot(page, 'fase6k-bistade-ipad');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });
  it('fase 6l: udkigstårnet ringer med klokken og kalder ridderen', async () => {
    const { context, page, errors } = await open(browser, 'ipad', '/?bane=skoven-sandkasse');
    try {
      await page.waitForSelector('body[data-spil="skoven-sandkasse"]', { timeout: 15000 });
      const borg = (await page.evaluate(() => window.aos.spil())).bygninger.find((b) => b.navn === 'borg');
      const k = borg.kol, r = borg.raek;
      const g = await page.evaluate(() => window.aos.grafik());
      assert.ok(g.endelige.includes('bygninger/udkigstaarn/udkigstaarn'));
      await page.evaluate(() => window.aos.zoom(2));
      // ridderen kan ikke selv se trolden, men tårnet kan; alt i ét kald, så CI ikke når at køre videre imens
      const s = await page.evaluate(([k, r]) => {
        const taarn = window.aos.saet('udkigstaarn', 0, k + 5, r + 1);
        const ridder = window.aos.skab('ridder', 0, k + 3, r + 1);
        const trold = window.aos.skab('trold', 1, k + 12, r + 1);
        // trolden er på vej mod borgen; en fjende, der bare står, får ikke klokken til at ringe
        window.aos.flyt(trold, k + 5, r + 1);
        window.aos.spol(0.2);
        const f = window.aos.spil().figurer;
        return { taarn, ridder: f.find((x) => x.id === ridder), trold: f.find((x) => x.id === trold) };
      }, [k, r]);
      assert.ok(s.taarn !== null && s.ridder && s.trold, 'kunne sættes');
      assert.equal(s.ridder.ordre, 'angrib', 'ridderen blev ikke kaldt');
      // klokken svinger over tårnet i to sekunder af spillets tid
      await page.waitForTimeout(100);
      await screenshot(page, 'fase6l-udkigstaarn-ipad');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });
  it('fase 6m: kæmpetrolden er tegnet og meget større end en trold', async () => {
    const { context, page, errors } = await open(browser, 'ipad', '/?bane=skoven-sandkasse');
    try {
      await page.waitForSelector('body[data-spil="skoven-sandkasse"]', { timeout: 15000 });
      const borg = (await page.evaluate(() => window.aos.spil())).bygninger.find((b) => b.navn === 'borg');
      const k = borg.kol, r = borg.raek;
      const g = await page.evaluate(() => window.aos.grafik());
      assert.ok(g.endelige.includes('figurer/kaempetrold/staa'));
      await page.evaluate(() => window.aos.zoom(2));
      const s = await page.evaluate(([k, r]) => {
        const kaempe = window.aos.skab('kaempetrold', 1, k + 6, r + 1);
        const trold = window.aos.skab('trold', 1, k + 4, r + 3);
        window.aos.spol(0.1);
        return { kaempe, trold };
      }, [k, r]);
      assert.ok(s.kaempe !== null && s.trold !== null, 'kunne skabes');
      await page.waitForTimeout(100);
      await screenshot(page, 'fase6m-kaempetrold-ipad');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });
  it('fase 6n: markedspladsen bytter træ til guld, og æselkaravanen kommer med en gave', async () => {
    const { context, page, errors } = await open(browser, 'ipad', '/?bane=skoven-sandkasse');
    try {
      await page.waitForSelector('body[data-spil="skoven-sandkasse"]', { timeout: 15000 });
      const borg = (await page.evaluate(() => window.aos.spil())).bygninger.find((b) => b.navn === 'borg');
      const k = borg.kol, r = borg.raek;
      const sat = await page.evaluate(([k, r]) => ({ id: window.aos.saet('markedsplads', 0, k + 3, r - 3), tid: window.aos.spil().tid }), [k, r]);
      assert.ok(sat.id !== null);
      const g = await page.evaluate(() => window.aos.grafik());
      for (const fil of ['markedsplads', 'aesel-0', 'aesel-1']) assert.ok(g.endelige.includes(`bygninger/markedsplads/${fil}`), fil);
      // vælg markedet med fingeren: strimlen viser de to byttekanpper
      const f = await fingre(page);
      await trykPaaTern(page, f, k + 4, r - 2);
      await page.waitForSelector('[data-knap="handel-trae"]', { state: 'visible', timeout: 20000 });
      assert.ok(await page.locator('[data-knap="handel-guld"]').isVisible());
      const foer = await page.evaluate(() => window.aos.spil().ressourcer);
      await trykPaaKnap(page, f, 'handel-trae');
      const efter = await page.evaluate(() => window.aos.spil().ressourcer);
      // arbejderne kan nå at aflevere lidt imens, derfor ikke helt præcist
      assert.ok(efter.trae <= foer.trae - 40, `træ ${foer.trae} -> ${efter.trae}`);
      assert.ok(efter.guld >= foer.guld + 30, `guld ${foer.guld} -> ${efter.guld}`);
      // æselkaravanen: spol frem til lige efter, at den er kommet (90 s efter, at markedet blev færdigt)
      await page.evaluate(() => window.aos.zoom(2));
      const k2 = await page.evaluate((t0) => {
        const foer = window.aos.spil();
        window.aos.spol(Math.max(0.1, t0 + 90.5 - foer.tid));
        return { foer: foer.ressourcer, efter: window.aos.spil().ressourcer };
      }, sat.tid);
      assert.ok(k2.efter.trae >= k2.foer.trae + 20 && k2.efter.guld >= k2.foer.guld + 20, `gaven kom ikke: ${JSON.stringify(k2)}`);
      await page.waitForTimeout(150);
      await screenshot(page, 'fase6n-markedsplads-ipad');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });
  it('fase 6o: trampolinen skyder ridderen ud over murene', async () => {
    const { context, page, errors } = await open(browser, 'ipad', '/?bane=skoven-sandkasse');
    try {
      await page.waitForSelector('body[data-spil="skoven-sandkasse"]', { timeout: 15000 });
      const borg = (await page.evaluate(() => window.aos.spil())).bygninger.find((b) => b.navn === 'borg');
      const k = borg.kol, r = borg.raek;
      const g = await page.evaluate(() => window.aos.grafik());
      assert.ok(g.endelige.includes('bygninger/trampolin/trampolin'));
      await page.evaluate(() => window.aos.zoom(2));
      // en ring af mure med en trampolin og en ridder indeni; ridderen sendes ud. Alt i ét kald, så CI ikke kører videre imens.
      const s = await page.evaluate(([k, r]) => {
        let mure = 0;
        for (let kk = k + 4; kk <= k + 8; kk++) for (let rr = r - 1; rr <= r + 3; rr++) {
          if (kk > k + 4 && kk < k + 8 && rr > r - 1 && rr < r + 3) continue;
          if (window.aos.saet('mur', 0, kk, rr) !== null) mure++;
        }
        const trampolin = window.aos.saet('trampolin', 0, k + 6, r + 1);
        const ridder = window.aos.skab('ridder', 0, k + 5, r + 2);
        window.aos.flyt(ridder, k + 12, r + 1);
        let hoejest = 0;
        for (let i = 0; i < 200; i++) {
          window.aos.spol(0.1);
          const f = window.aos.spil().figurer.find((x) => x.id === ridder);
          hoejest = Math.max(hoejest, f.hoejde);
          if (f.hoejde > 1.2) break;
        }
        return { mure, trampolin, ridder, hoejest };
      }, [k, r]);
      assert.equal(s.mure, 16, 'murene kunne ikke sættes');
      assert.ok(s.trampolin !== null && s.ridder !== null, 'kunne sættes');
      assert.ok(s.hoejest > 1.2, `ridderen hoppede ikke: ${s.hoejest}`);
      await page.waitForTimeout(100);
      await screenshot(page, 'fase6o-trampolin-ipad');
      // ridderen lander uden for murene
      const ude = await page.evaluate((id) => {
        window.aos.spol(6);
        return window.aos.spil().figurer.find((x) => x.id === id);
      }, s.ridder);
      assert.ok(ude.x > k + 9, `ridderen kom ikke ud: ${ude.x}`);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });
  it('fase 6p: jordhajen og lavabamsen er tegnet, og jordhajen sluger en trold', async () => {
    const { context, page, errors } = await open(browser, 'ipad', '/?bane=skoven-sandkasse');
    try {
      await page.waitForSelector('body[data-spil="skoven-sandkasse"]', { timeout: 15000 });
      const borg = (await page.evaluate(() => window.aos.spil())).bygninger.find((b) => b.navn === 'borg');
      const k = borg.kol, r = borg.raek;
      const g = await page.evaluate(() => window.aos.grafik());
      for (const navn of ['jordhaj', 'lavabamse']) for (const fil of ['staa', 'gaa-0', 'slaa-1']) assert.ok(g.endelige.includes(`figurer/${navn}/${fil}`), `${navn}/${fil}`);
      await page.evaluate(() => window.aos.zoom(2));
      const s = await page.evaluate(([k, r]) => {
        const haj = window.aos.skab('jordhaj', 0, k + 4, r + 1);
        const bamse = window.aos.skab('lavabamse', 0, k + 4, r + 3);
        const trold = window.aos.skab('trold', 1, k + 9, r + 1);
        window.aos.spol(0.5);
        return { haj, bamse, trold };
      }, [k, r]);
      assert.ok(s.haj !== null && s.bamse !== null && s.trold !== null, 'kunne skabes');
      await page.waitForTimeout(100);
      await screenshot(page, 'fase6p-jordhaj-lavabamse-ipad');
      const efter = await page.evaluate(([haj, trold]) => {
        window.aos.spol(6);
        const f = window.aos.spil().figurer;
        return { haj: f.some((x) => x.id === haj), trold: f.some((x) => x.id === trold) };
      }, [s.haj, s.trold]);
      assert.deepEqual(efter, { haj: false, trold: false }, 'jordhajen slugte ikke trolden');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });
  it('fase 6q: ørnen bærer en trold væk, og aben klatrer over en mur', async () => {
    const { context, page, errors } = await open(browser, 'ipad', '/?bane=skoven-sandkasse');
    try {
      await page.waitForSelector('body[data-spil="skoven-sandkasse"]', { timeout: 15000 });
      const borg = (await page.evaluate(() => window.aos.spil())).bygninger.find((b) => b.navn === 'borg');
      const k = borg.kol, r = borg.raek;
      await page.evaluate(() => window.aos.zoom(1.4));
      const s = await page.evaluate(([k, r]) => {
        let mure = 0;
        // muren står over borgen på skærmen, og ørnen og trolden til højre for den
        for (let kk = k - 1; kk <= k + 5; kk++) if (window.aos.saet('mur', 0, kk, r - 4) !== null) mure++;
        const abe = window.aos.skab('abe', 0, k + 3, r - 2);
        window.aos.flyt(abe, k + 3, r - 6);
        const oern = window.aos.skab('oern', 0, k + 4, r);
        const trold = window.aos.skab('trold', 1, k + 5, r);
        let hoejest = 0;
        for (let i = 0; i < 60; i++) {
          window.aos.spol(0.1);
          const f = window.aos.spil().figurer.find((x) => x.id === trold);
          hoejest = Math.max(hoejest, f.hoejde);
          // lige efter grebet, mens ørnen og trolden stadig er tæt på borgen
          if (f.hoejde > 0) { window.aos.spol(0.6); break; }
        }
        const a = window.aos.spil().figurer.find((x) => x.id === abe);
        return { mure, abe: a, oern, trold, hoejest };
      }, [k, r]);
      assert.equal(s.mure, 7, 'murene kunne ikke sættes');
      assert.ok(s.hoejest > 0.5, `ørnen greb ikke trolden: ${s.hoejest}`);
      await page.waitForTimeout(100);
      await screenshot(page, 'fase6q-oern-abe-ipad');
      const efter = await page.evaluate(([abe, trold]) => {
        window.aos.spol(8);
        const f = window.aos.spil().figurer;
        return { abe: f.find((x) => x.id === abe), trold: f.find((x) => x.id === trold) };
      }, [s.abe.id, s.trold]);
      assert.ok(efter.abe.y < r - 5, `aben kom ikke over muren: ${efter.abe.y}`);
      assert.equal(efter.trold?.hoejde ?? 0, 0, 'trolden blev ikke sluppet');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });
  it('fase 6r: et tryk på muren og på knappen laver en port, som ridderen går igennem', async () => {
    const { context, page, errors } = await open(browser, 'ipad', '/?bane=skoven-sandkasse');
    try {
      await page.waitForSelector('body[data-spil="skoven-sandkasse"]', { timeout: 15000 });
      const borg = (await page.evaluate(() => window.aos.spil())).bygninger.find((b) => b.navn === 'borg');
      const k = borg.kol, r = borg.raek;
      const g = await page.evaluate(() => window.aos.grafik());
      for (const fil of ['mur/mur-aaben-x', 'mur/mur-aaben-y', 'voldgrav/voldgrav-aaben-x', 'voldgrav/voldgrav-aaben-y']) assert.ok(g.endelige.includes(`bygninger/${fil}`), fil);
      await page.evaluate(() => window.aos.zoom(1.4));
      // en mur over borgen på skærmen (række r - 4), en voldgrav ved siden af, og ridderen på borgens side
      const s = await page.evaluate(([k, r]) => {
        let mure = 0;
        for (let kk = k - 1; kk <= k + 5; kk++) if (window.aos.saet(kk === k + 4 ? 'voldgrav' : 'mur', 0, kk, r - 4) !== null) mure++;
        const ridder = window.aos.skab('ridder', 0, k + 2, r - 2);
        return { mure, ridder };
      }, [k, r]);
      assert.equal(s.mure, 7, 'murene kunne ikke sættes');
      const f = await fingre(page);
      for (const [kk, navn] of [[k + 2, 'mur'], [k + 4, 'voldgrav']]) {
        await trykPaaTern(page, f, kk, r - 4);
        await page.waitForSelector('[data-knap="port"]', { state: 'visible', timeout: 20000 });
        await trykPaaKnap(page, f, 'port');
        const aaben = await page.evaluate(([kk, rr]) => window.aos.spil().bygninger.find((b) => b.kol === kk && b.raek === rr)?.aaben, [kk, r - 4]);
        assert.equal(aaben, true, `${navn} blev ikke åbnet`);
      }
      const efter = await page.evaluate(([id, k, r]) => {
        window.aos.flyt(id, k + 2, r - 7);
        window.aos.spol(5);
        return window.aos.spil().figurer.find((x) => x.id === id);
      }, [s.ridder, k, r]);
      assert.ok(efter.y < r - 5, `ridderen kom ikke gennem porten: ${efter.y}`);
      await page.waitForTimeout(100);
      await screenshot(page, 'fase6r-port-bro-ipad');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });
  it('fase 6s: havnen ved floden laver et hangarskib, som sejler og sender fly mod en trold', async () => {
    // sandkassen har ingen flod, så den første bane bruges
    const { context, page, errors } = await open(browser, 'ipad', `/?bane=${BANE}`);
    try {
      await page.waitForSelector(`body[data-spil="${BANE}"]`, { timeout: 15000 });
      const g = await page.evaluate(() => window.aos.grafik());
      for (const fil of ['bygninger/havn/havn', 'bygninger/havn/fly', 'figurer/hangarskib/staa', 'figurer/hangarskib/slaa-0']) assert.ok(g.endelige.includes(fil), fil);
      // en havn ved floden: det første sted på kortet, den må stå
      const s = await page.evaluate(() => {
        for (let r = 4; r < 92; r++) {
          for (let k = 4; k < 92; k++) {
            if (window.aos.terraen(k, r) !== 'graes') continue;
            const havn = window.aos.saet('havn', 0, k, r);
            if (havn !== null) return { havn, k, r };
          }
        }
        return null;
      });
      assert.ok(s, 'havnen kunne ikke stå nogen steder');
      await page.evaluate(([k, r]) => {
        window.aos.zoom(1.1);
        window.aos.kig(k + 1, r + 1);
        window.aos.giv(1000, 1000);
      }, [s.k, s.r]);
      await page.waitForTimeout(300);
      const f = await fingre(page);
      for (let i = 0; i < 4; i++) {
        await trykPaaTern(page, f, s.k + (i % 2), s.r + (i >> 1));
        if (await page.locator('[data-knap="laver-hangarskib"]').isVisible()) break;
      }
      await page.waitForSelector('[data-knap="laver-hangarskib"]', { state: 'visible', timeout: 20000 });
      await trykPaaKnap(page, f, 'laver-hangarskib');
      const skib = await page.evaluate(() => {
        window.aos.spol(20);
        return window.aos.spil().figurer.find((x) => x.navn === 'hangarskib');
      });
      assert.ok(skib, 'der kom intet hangarskib');
      const vand = await page.evaluate(([x, y]) => window.aos.terraen(Math.floor(x), Math.floor(y)), [skib.x, skib.y]);
      assert.ok(['vand', 'vadested'].includes(vand), `skibet er på ${vand}`);
      // en trold på land et godt stykke fra skibet: skibet sender fly
      const trold = await page.evaluate(([x, y]) => {
        for (let d = 5; d <= 8; d++) {
          for (const [dk, dr] of [[-d, 0], [d, 0], [0, -d], [0, d]]) {
            const k = Math.floor(x) + dk, r = Math.floor(y) + dr;
            if (window.aos.terraen(k, r) === 'graes') {
              const id = window.aos.skab('trold', 1, k, r);
              if (id !== null) return { id, k, r };
            }
          }
        }
        return null;
      }, [skib.x, skib.y]);
      assert.ok(trold, 'trolden kunne ikke stå på land ved skibet');
      for (let i = 0; i < 40; i++) {
        const t = await page.evaluate((id) => window.aos.spil().figurer.find((x) => x.id === id), trold.id);
        if (!t || t.liv < t.maksLiv) break;
        await page.waitForTimeout(100);
      }
      const t = await page.evaluate((id) => window.aos.spil().figurer.find((x) => x.id === id), trold.id);
      assert.ok(!t || t.liv < t.maksLiv, 'skibet ramte ikke trolden');
      await page.waitForTimeout(250);
      await screenshot(page, 'fase6s-havn-hangarskib-ipad');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });
  it('fase 6t: tårnet og muren opgraderes med knappen og får stjerner', async () => {
    const { context, page, errors } = await open(browser, 'ipad', '/?bane=skoven-sandkasse');
    try {
      await page.waitForSelector('body[data-spil="skoven-sandkasse"]', { timeout: 15000 });
      const borg = (await page.evaluate(() => window.aos.spil())).bygninger.find((b) => b.navn === 'borg');
      const k = borg.kol, r = borg.raek;
      await page.evaluate(() => window.aos.zoom(1.4));
      const s = await page.evaluate(([k, r]) => {
        window.aos.giv(1000, 1000);
        const taarn = window.aos.saet('taarn', 0, k + 4, r - 4);
        let mure = 0;
        for (let kk = k - 1; kk <= k + 2; kk++) if (window.aos.saet('mur', 0, kk, r - 4) !== null) mure++;
        return { taarn, mure };
      }, [k, r]);
      assert.ok(s.taarn !== null && s.mure === 4, 'tårnet og murene kunne ikke sættes');
      const f = await fingre(page);
      const niveau = (kk) => page.evaluate(([kk, rr]) => window.aos.spil().bygninger.find((b) => b.kol === kk && b.raek === rr)?.niveau, [kk, r - 4]);
      await trykPaaTern(page, f, k + 4, r - 4);
      for (let i = 0; i < 2; i++) {
        await page.waitForSelector('[data-knap="opgrader"]', { state: 'visible', timeout: 20000 });
        await trykPaaKnap(page, f, 'opgrader');
        await page.waitForTimeout(150);
      }
      assert.equal(await niveau(k + 4), 3, 'tårnet blev ikke opgraderet to gange');
      await page.waitForSelector('[data-knap="opgrader"]', { state: 'hidden', timeout: 5000 });
      // ét tryk på muren opgraderer hele stykket
      await trykPaaTern(page, f, k, r - 4);
      await page.waitForSelector('[data-knap="opgrader"]', { state: 'visible', timeout: 20000 });
      await trykPaaKnap(page, f, 'opgrader');
      await page.waitForTimeout(150);
      for (let kk = k - 1; kk <= k + 2; kk++) assert.equal(await niveau(kk), 2, `muren i ${kk} blev ikke opgraderet`);
      await page.waitForTimeout(100);
      await screenshot(page, 'fase6t-opgradering-ipad');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });
  it('fase 6g: billedarkene ligger kun på grafikkortet, og spillet starter forfra, hvis grafikkortet mistes', async () => {
    const { context, page, errors } = await open(browser, 'ipad', `/?bane=${BANE}`);
    try {
      await page.waitForSelector(`body[data-spil="${BANE}"]`, { timeout: 15000 });
      const g = await page.evaluate(() => window.aos.grafik());
      assert.ok(g.ark.length >= 2);
      // frigivelsen kræver WebGL (som på iPad); uden grafikkort beholder Phaser lærredet
      assert.ok(g.webgl, 'browseren i testen skal have WebGL');
      for (const a of g.ark) {
        // teksturen har stadig sin størrelse, men lærredet bag den er frigivet
        assert.ok(a.bredde === 4096 && a.hoejde >= 1024, `${a.navn} ${a.bredde} x ${a.hoejde}`);
        assert.equal(a.laerred, 0, `${a.navn} holder stadig ${a.laerred} byte`);
      }
      // ingen kopi af arkene i JavaScript (før over 150 MB, fordi addCanvas tog en kopi af alle punkterne)
      const heap = await page.evaluate(() => performance.memory?.usedJSHeapSize ?? 0);
      assert.ok(heap < 100e6, `JavaScript bruger ${Math.round(heap / 1e6)} MB`);
      // grafikken tegnes stadig: borgen og skoven er på skærmen
      await page.evaluate(() => window.aos.zoom(1));
      await page.waitForTimeout(400);
      await screenshot(page, 'fase6g-efter-frigivelse-ipad');
      // og den tegnes rigtigt: borgens blå tage ses på lærredet (et ark lagt op efter frigivelsen ville være sort)
      assert.ok((await blaaPunkter(page)) > 500, 'borgens blå tage ses ikke');

      // mist grafikkortet og få det igen: spillet starter forfra med billedarkene tegnet på ny
      await page.evaluate(() => {
        const gl = document.querySelector('#game canvas').getContext('webgl2') ?? document.querySelector('#game canvas').getContext('webgl');
        const tab = gl.getExtension('WEBGL_lose_context');
        tab.loseContext();
        setTimeout(() => tab.restoreContext(), 200);
      });
      await page.waitForEvent('load', { timeout: 15000 });
      await page.waitForSelector(`body[data-spil="${BANE}"]`, { timeout: 15000 });
      const igen = await page.evaluate(() => window.aos.grafik());
      assert.ok(igen.endelige.includes('bygninger/borg/borg'));
      assert.ok(igen.ark.every((a) => a.laerred === 0));
      await page.evaluate(() => window.aos.zoom(1));
      await page.waitForTimeout(400);
      assert.ok((await blaaPunkter(page)) > 500, 'borgens blå tage ses ikke efter genstart');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });
});
