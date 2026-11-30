// Hoja propia de compartir (cuando el sistema no tiene la suya) en claro y oscuro, y aviso «listo para
// compartir» cuando el toque del usuario ha caducado.
const { chromium, devices } = require('playwright'); const path = require('path');
const { check, ejecutar } = require('./comprobar');
const D = path.join(__dirname, 'fixtures'), U = 'http://127.0.0.1:8765/', OUT = path.join(__dirname, 'out');

ejecutar('Hoja de compartir', async () => {
  const b = await chromium.launch();
  for (const [dev, scheme] of [['Desktop Chrome', 'light'], ['Pixel 7', 'light'], ['Pixel 7', 'dark']]) {
    const tag = dev.replace(/ /g, '') + '-' + scheme; console.log('== ' + tag);
    const ctx = await b.newContext({ ...devices[dev], colorScheme: scheme, acceptDownloads: true }); const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', e => errs.push(e.message)); await page.addInitScript(() => { delete Navigator.prototype.share; delete Navigator.prototype.canShare; });
    await page.goto(U); await page.waitForTimeout(500);
    await page.setInputFiles('.fileIn >> nth=0', path.join(D, 'test-a.pdf')); await page.waitForTimeout(1500);
    await page.click('#bShare'); await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(OUT, 'hoja-compartir-' + tag + '.png') });
    const meta = await page.textContent('#shareAltMeta'), foco = await page.evaluate(() => document.activeElement.dataset.sapp);
    check('la hoja enseña el tamaño del PDF', /\d+ KB/.test(meta), meta);
    check('el foco empieza en «Correo»', foco === 'mail', foco);
    if (scheme === 'light' && dev === 'Pixel 7') {
      const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-sapp=download]')]);
      check('«Descargar» descarga el PDF y cierra la hoja', dl.suggestedFilename() === 'test-a.pdf' && await page.isHidden('#shareAlt'), dl.suggestedFilename());
      await page.click('#bShare'); await page.waitForTimeout(500); await page.keyboard.press('Escape');
      check('Esc cierra la hoja', await page.isHidden('#shareAlt'));
    }
    check('sin errores de JavaScript', errs.length === 0, errs); await ctx.close();
  }
  console.log('== Toque caducado');
  { const ctx = await b.newContext({ ...devices['Pixel 7'] }); const page = await ctx.newPage();
    await page.addInitScript(() => { navigator.canShare = () => true; navigator.share = async () => {}; Object.defineProperty(navigator, 'userActivation', { get: () => ({ isActive: false }) }); });
    await page.goto(U); await page.waitForTimeout(500);
    await page.setInputFiles('.fileIn >> nth=0', path.join(D, 'test-a.pdf')); await page.waitForTimeout(1500);
    await page.click('#bShare'); await page.waitForTimeout(800); await page.screenshot({ path: path.join(OUT, 'hoja-compartir-listo.png') });
    const meta = await page.textContent('#shareMeta');
    check('pide un toque para compartir y enseña el tamaño', /\d+ KB/.test(meta), meta);
    await ctx.close(); }
  await b.close();
});
