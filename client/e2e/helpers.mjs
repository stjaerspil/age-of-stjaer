import { chromium, devices } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

/** Adressen på en kørende vært (docker run -p 8080:8080 ...). */
export const BASE_URL = process.env.BASE_URL ?? 'http://127.0.0.1:8080';

/** iPad i liggende format (først) og en telefon. Touch er slået til begge steder. */
export const SIZES = {
  ipad: { ...devices['iPad (gen 7) landscape'] },
  telefon: { ...devices['iPhone 13 landscape'] },
};

export async function launch() {
  // PW_CHROMIUM peger på en lokal Chromium, hvis Playwrights egen ikke er installeret.
  return chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
}

/** Åbn siden og saml konsolfejl og CSP-brud. Portalen svarer ikke på en lokal adresse, og det er i orden. */
export async function open(browser, size) {
  const context = await browser.newContext(SIZES[size]);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const text = m.text();
    // Portalens SDK og /api/v1/mig afviser localhost. Det er forventet og ikke en fejl i spillet.
    if (/stjaerspillet\.dk/.test(text) || /Failed to load resource/.test(text)) return;
    errors.push(text);
  });
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) => {
      console.error(`CSP-brud: ${e.violatedDirective} ${e.blockedURI}`);
    });
  });
  await page.goto(BASE_URL + '/');
  return { context, page, errors };
}

export async function screenshot(page, name) {
  const dir = process.env.SCREENSHOT_DIR;
  if (!dir) return;
  mkdirSync(dir, { recursive: true });
  await page.screenshot({ path: join(dir, `${name}.png`) });
}
