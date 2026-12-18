// Rend la planche de présentation en PNG et PDF (Chromium / Playwright)
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const here = __dirname;
  const out = path.join(here, '..', '05-presentation');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1600, height: 1200 }, deviceScaleFactor: 2 });
  await page.goto('file://' + path.join(here, 'planche.html'));
  await page.waitForLoadState('networkidle');
  await page.evaluate(async () => { await Promise.all([...document.images].map(i => i.decode().catch(() => {}))); await document.fonts.ready; });
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.screenshot({ path: path.join(out, 'laguinedje-planche-presentation.png'), fullPage: true });
  await page.pdf({ path: path.join(out, 'laguinedje-planche-presentation.pdf'), width: '1600px', height: h + 'px', printBackground: true, pageRanges: '1' });
  const broken = await page.evaluate(() => [...document.images].filter(i => !i.naturalWidth).map(i => i.src));
  console.log('hauteur', h, 'images cassées', broken);
  await browser.close();
})();
