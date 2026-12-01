// Tegner hjemmeskærmens ikoner (borgen på himmel og græs) med Playwright. Kør fra client/: node ../tools/lav-ikoner.cjs
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch({ ...(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}) });
  const borg = 'data:image/svg+xml;base64,' + fs.readFileSync('src/content/bygninger/borg/grafik/borg.svg').toString('base64');
  for (const [n, navn, s] of [[180, 'apple-touch-icon', 1.08], [192, 'ikon-192', 1.08], [512, 'ikon-512', 1.08], [512, 'ikon-512-maskable', 0.86]]) {
    const p = await b.newPage({ viewport: { width: n, height: n } });
    await p.setContent(`<html><body style="margin:0;width:${n}px;height:${n}px;overflow:hidden;background:linear-gradient(#7fd3ee 0 52%,#8fd15c 52%);display:flex;align-items:center;justify-content:center">
      <img src="${borg}" style="width:${n * s}px;height:${n * s}px;object-fit:contain;margin-top:${n * 0.04}px"></body></html>`);
    await p.waitForTimeout(200);
    await p.screenshot({ path: `public/${navn}.png` });
  }
  await b.close();
})();
