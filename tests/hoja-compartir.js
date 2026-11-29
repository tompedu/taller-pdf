const { chromium, devices } = require('playwright'); const path = require('path'); const D = path.join(__dirname, 'fixtures'); const U = 'http://127.0.0.1:8765/';
(async () => {
  const b = await chromium.launch();
  for (const [dev, scheme] of [['Desktop Chrome', 'light'], ['Pixel 7', 'light'], ['Pixel 7', 'dark']]) {
    const ctx = await b.newContext({ ...devices[dev], colorScheme: scheme, acceptDownloads: true }); const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', e => errs.push(e.message)); await page.addInitScript(() => { delete Navigator.prototype.share; delete Navigator.prototype.canShare; });
    await page.goto(U); await page.waitForTimeout(500);
    await page.setInputFiles('.fileIn >> nth=0', path.join(D, 'test-a.pdf')); await page.waitForTimeout(1500);
    await page.click('#bShare'); await page.waitForTimeout(800);
    const tag = dev.replace(/ /g, '') + '-' + scheme;
    await page.screenshot({ path: 'v20-alt-' + tag + '.png' });
    console.log(tag, 'meta', await page.textContent('#shareAltMeta'), 'focus', await page.evaluate(() => document.activeElement.dataset.sapp));
    if (scheme === 'light' && dev === 'Pixel 7') {
      const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-sapp=download]')]); console.log('  descargar tile', dl.suggestedFilename(), 'closed', await page.isHidden('#shareAlt'));
      await page.click('#bShare'); await page.waitForTimeout(500); await page.keyboard.press('Escape'); console.log('  esc closes', await page.isHidden('#shareAlt'));
    }
    console.log('  errors', errs); await ctx.close();
  }
  // hoja "listo" (con hoja de compartir del sistema y activación caducada)
  { const ctx = await b.newContext({ ...devices['Pixel 7'] }); const page = await ctx.newPage();
    await page.addInitScript(() => { navigator.canShare = () => true; navigator.share = async () => {}; Object.defineProperty(navigator, 'userActivation', { get: () => ({ isActive: false }) }); });
    await page.goto(U); await page.waitForTimeout(500);
    await page.setInputFiles('.fileIn >> nth=0', path.join(D, 'test-a.pdf')); await page.waitForTimeout(1500);
    await page.click('#bShare'); await page.waitForTimeout(800); await page.screenshot({ path: path.join(__dirname, 'out', 'v20-ready.png') });
    console.log('ready meta', await page.textContent('#shareMeta'));
    await ctx.close(); }
  await b.close();
})();
