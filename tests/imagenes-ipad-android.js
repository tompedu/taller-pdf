const { chromium, devices } = require('playwright'); const path = require('path'); const D = path.join(__dirname, 'fixtures');
const MOCK = `window.AutoScript = { setAppName(){}, cargarAppAfirma(){}, sign(){} };`;
// simula Safari: createImageBitmap con opciones lanza TypeError; ctx.filter no existe
const SAFARI = `(() => { const o = window.createImageBitmap; window.createImageBitmap = function(src, a, ...r) { if (a && typeof a === 'object') return Promise.reject(new TypeError('Type error')); return o.call(this, src, a, ...r); };
  Object.defineProperty(CanvasRenderingContext2D.prototype, 'filter', { get(){ return undefined; }, set(){} }); })();`;
(async () => {
  const b = await chromium.launch();
  for (const dev of ['iPad Pro 11', 'Pixel 7', 'Desktop Chrome']) {
    const ctx = await b.newContext({ ...devices[dev], acceptDownloads: true }); const page = await ctx.newPage();
    if (dev.startsWith('iPad')) await page.addInitScript(SAFARI);
    const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 150)); });
    await page.route('**/vendor/autoscript.js', r => r.fulfill({ body: MOCK, contentType: 'application/javascript' }));
    await page.goto('http://127.0.0.1:8765/'); await page.waitForTimeout(400);
    console.log('==', dev, );
    // escáner, 3 fotos
    await page.click('#bScanHome'); await page.waitForTimeout(200);
    for (const [i, f] of ['scan1.jpg', 'scan2.jpg', 'scan3.jpg'].entries()) {
      await page.setInputFiles(i ? '#scanFoot input[type=file]' : '#scanCam', path.join(D, f));
      await page.waitForSelector('#scanAdj:not([hidden])', { timeout: 20000 });
      await page.click('[data-sact=apply]'); await page.waitForSelector('#scanRes:not([hidden])', { timeout: 30000 });
    }
    console.log('scan count', await page.textContent('#scanCount'));
    if (dev.startsWith('iPad')) await page.screenshot({ path: path.join(__dirname, 'out', 'v15-ipad-scan.png') });
    await page.click('[data-sact=finish]'); await page.waitForSelector('.epage canvas', { timeout: 20000 });
    // fotos a PDF (añadir imagen como página)
    await page.setInputFiles('#menuFile', path.join(D, 'scan2.jpg')); await page.waitForTimeout(2500);
    console.log('pages', await page.locator('.epage').count());
    const toasts = await page.$$eval('.toast', t => t.map(x => x.textContent)); if (toasts.length) console.log('toasts', toasts);
    // insertar imagen
        await page.setInputFiles('#imgPick', path.join(D, 'scan3.jpg')); await page.waitForTimeout(1200);
    console.log('img items', await page.evaluate(() => document.querySelectorAll('.epage image, .epage img').length));
    // firma desde imagen
    await page.setInputFiles('#sigFile', path.join(D, 'scan1.jpg')); await page.waitForTimeout(1200);
    console.log('sig msg', await page.textContent('#upMsg'));
    if (dev.startsWith('iPad')) await page.screenshot({ path: path.join(__dirname, 'out', 'v15-ipad-editor.png') });
    console.log('errors', errs);
    await ctx.close();
  }
  await b.close();
})();
