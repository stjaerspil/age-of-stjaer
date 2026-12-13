import { chromium, devices } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Adressen på en kørende vært (docker run -p 8080:8080 ...). */
export const BASE_URL = process.env.BASE_URL ?? 'http://127.0.0.1:8080';

/** iPad i liggende format (først), en telefon med touch på langs og på højkant, og en PC med mus. */
export const SIZES = {
  ipad: { ...devices['iPad (gen 7) landscape'] },
  telefon: { ...devices['iPhone 13 landscape'] },
  /** Telefon på højkant: en almindelig og en stor iPhone (som Martins). */
  hoejkant: { ...devices['iPhone 13'] },
  hoejkantStor: { ...devices['iPhone 15 Pro Max'] },
  pc: { ...devices['Desktop Chrome'] },
};

export async function launch() {
  // PW_CHROMIUM peger på en lokal Chromium, hvis Playwrights egen ikke er installeret.
  return chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
}

/**
 * Åbn siden og saml konsolfejl og CSP-brud. Portalen svarer ikke på en lokal adresse, og det er i orden.
 * Som standard kun prøvekortet fra fase 2 (uden banevalg), som kameraets tests bruger. Spillets tests giver selv en sti.
 */
export async function open(browser, size, sti = '/?kort=proeve', foer = async () => {}) {
  const context = await browser.newContext(SIZES[size]);
  // Portalen findes ikke på testens vært. Afvis kaldene med det samme, så siden ikke venter på dem (load-hændelsen
  // venter på portalens script), og testene ikke afhænger af, om portalen kan nås fra CI.
  // Portalen ligger på samme domæne som spillet og hentes med sti fra roden (/sdk/stjaer.js, /api/v1/...).
  await context.route((u) => u.origin === new URL(BASE_URL).origin && /^\/(sdk|api)\//.test(u.pathname), (r) => r.abort());
  // Under /spil/aos/ hentes den fælles top fra /spil/shared/ (mini-games på portalens domæne). Her svarer spillets egen kopi.
  await context.route((u) => u.origin === new URL(BASE_URL).origin && u.pathname.startsWith('/spil/shared/'), (r) => {
    const fil = new URL(r.request().url()).pathname.slice('/spil/shared/'.length);
    if (!/^stjaer-[a-z]+\.(js|css)$/.test(fil)) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ path: fileURLToPath(new URL(`../public/shared/${fil}`, import.meta.url)) });
  });
  // En test kan lægge sine egne ruter ovenpå (fx en falsk portal). Den sidst lagte rute vinder.
  await foer(context);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const text = m.text();
    // Portalens SDK og /api/v1/mig findes ikke her. Det er forventet og ikke en fejl i spillet.
    if (/Failed to load resource/.test(text)) return;
    errors.push(text);
  });
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) => {
      console.error(`CSP-brud: ${e.violatedDirective} ${e.blockedURI}`);
    });
  });
  await page.goto(BASE_URL + sti);
  return { context, page, errors };
}

export async function screenshot(page, name) {
  const dir = process.env.SCREENSHOT_DIR;
  if (!dir) return;
  mkdirSync(dir, { recursive: true });
  await page.screenshot({ path: join(dir, `${name}.png`) });
}

/**
 * Rigtige berøringer med flere fingre gennem Chrome DevTools (Playwright kan selv kun lave et enkelt tryk).
 * Punkter er i CSS-pixel på siden.
 */
export async function fingre(page) {
  const cdp = await page.context().newCDPSession(page);
  const send = (type, punkter) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: punkter.map(([x, y], id) => ({ x, y, id })) });
  return {
    /** Bevæg fingrene fra `fra` til `til` i `skridt` små ryk, som en rigtig finger (ca. 60 billeder i sekundet). */
    async bevaeg(fra, til, skridt = 12) {
      await send('touchStart', fra);
      for (let i = 1; i <= skridt; i++) {
        const t = i / skridt;
        await send('touchMove', fra.map(([x, y], k) => [x + (til[k][0] - x) * t, y + (til[k][1] - y) * t]));
        await page.waitForTimeout(16);
      }
      await page.waitForTimeout(150); // hold stille, så kortet ikke glider videre
      await send('touchEnd', []);
    },
    async tryk(x, y) {
      await send('touchStart', [[x, y]]);
      await page.waitForTimeout(40);
      await send('touchEnd', []);
    },
  };
}

export async function status(page) {
  return page.evaluate(() => window.aos.status());
}

/** Spillets tilstand (se window.aos i main.ts). */
export const spilNu = (page) => page.evaluate(() => window.aos.spil());

/** Et tern og en knap som punkter på siden, og et tryk med en finger på dem. */
export const ternPunkt = (page, kol, raek) => page.evaluate(([k, r]) => window.aos.tern(k, r), [kol, raek]);
export async function trykPaaKnap(page, f, navn) {
  // CI-maskinen kan være meget langsom, så vent på knappen i stedet for at kræve den med det samme
  const knap = page.locator(`[data-knap="${navn}"]`);
  await knap.waitFor({ state: 'visible', timeout: 20000 }).catch(() => {});
  // En bane på eventyrets sti kan ligge uden for skærmen på en telefon: rul den frem først.
  await knap.scrollIntoViewIfNeeded({ timeout: 5000 }).catch(() => {});
  const b = await knap.boundingBox();
  if (!b) throw new Error(`knappen ${navn} kan ikke ses`);
  await f.tryk(b.x + b.width / 2, b.y + b.height / 2);
  await page.waitForTimeout(200);
}
/**
 * Start en af spillets baner fra forsiden, som et barn gør det: eventyret, banen på stien og en modstander
 * (let, normal eller svær).
 */
export async function spilBane(page, f, bane, svaerhed = 'normal') {
  await page.waitForSelector('.start [data-knap="eventyr"]', { timeout: 30000 });
  await trykPaaKnap(page, f, 'eventyr');
  await trykPaaKnap(page, f, `bane-${bane}`);
  await trykPaaKnap(page, f, `spil-${svaerhed}`);
}
export async function trykPaaTern(page, f, kol, raek) {
  const p = await ternPunkt(page, kol, raek);
  await f.tryk(p.x, p.y);
  await page.waitForTimeout(200);
}

/** Åbn den fælles burgermenu med et tryk. */
export async function aabnMenu(page) {
  await page.locator('.st-top [data-testid="menu"]').tap();
  await page.waitForSelector('.st-panel', { state: 'visible', timeout: 5000 });
}

/** Luk den fælles burgermenu med et tryk ved siden af. */
export async function lukMenu(page) {
  const s = page.viewportSize();
  await page.touchscreen.tap(30, s.height - 30);
  await page.waitForSelector('.st-panel', { state: 'hidden', timeout: 5000 });
}
