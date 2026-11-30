// Escáner, fotos a PDF, insertar imagen y firma desde una foto en iPad (Safari simulado), Android y ordenador.
const { chromium, devices } = require('playwright'); const path = require('path');
const { check, ejecutar } = require('./comprobar');
const D = path.join(__dirname, 'fixtures'), OUT = path.join(__dirname, 'out');
const MOCK = `window.AutoScript = { setAppName(){}, cargarAppAfirma(){}, sign(){} };`;
// simula Safari: createImageBitmap con opciones lanza TypeError; ctx.filter no existe
const SAFARI = `(() => { const o = window.createImageBitmap; window.createImageBitmap = function(src, a, ...r) { if (a && typeof a === 'object') return Promise.reject(new TypeError('Type error')); return o.call(this, src, a, ...r); };
  Object.defineProperty(CanvasRenderingContext2D.prototype, 'filter', { get(){ return undefined; }, set(){} }); })();`;

ejecutar('Imágenes', async () => {
  const b = await chromium.launch();
  for (const dev of ['iPad Pro 11', 'Pixel 7', 'Desktop Chrome']) {
    console.log('== ' + dev);
    const ctx = await b.newContext({ ...devices[dev], acceptDownloads: true }); const page = await ctx.newPage();
    if (dev.startsWith('iPad')) await page.addInitScript(SAFARI);
    const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 150)); });
    await page.route('**/vendor/autoscript.js', r => r.fulfill({ body: MOCK, contentType: 'application/javascript' }));
    await page.goto('http://127.0.0.1:8765/'); await page.waitForTimeout(400);
    // escáner con 3 fotos
    await page.click('#bScanHome'); await page.waitForTimeout(200);
    for (const [i, f] of ['scan1.jpg', 'scan2.jpg', 'scan3.jpg'].entries()) {
      await page.setInputFiles(i ? '#scanFoot input[type=file]' : '#scanCam', path.join(D, f));
      await page.waitForSelector('#scanAdj:not([hidden])', { timeout: 20000 });
      await page.click('[data-sact=apply]'); await page.waitForSelector('#scanRes:not([hidden])', { timeout: 30000 });
    }
    const cuenta = await page.textContent('#scanCount');
    check('el escáner recoge 3 páginas', cuenta === '3 páginas', cuenta);
    if (dev.startsWith('iPad')) await page.screenshot({ path: path.join(OUT, 'imagenes-ipad-escaner.png') });
    await page.click('[data-sact=finish]'); await page.waitForSelector('.epage canvas', { timeout: 20000 });
    // una foto más como página
    await page.setInputFiles('#menuFile', path.join(D, 'scan2.jpg')); await page.waitForTimeout(2500);
    const n = await page.locator('.epage').count();
    check('una foto añadida como página → 4 páginas', n === 4, n);
    // insertar una imagen encima
    await page.setInputFiles('#imgPick', path.join(D, 'scan3.jpg')); await page.waitForTimeout(1200);
    const imgs = await page.evaluate(() => document.querySelectorAll('.epage image, .epage img').length);
    check('se inserta la imagen en la página', imgs === 1, imgs);
    // firma a partir de una foto
    await page.setInputFiles('#sigFile', path.join(D, 'scan1.jpg')); await page.waitForTimeout(1200);
    const msg = await page.textContent('#upMsg');
    check('la firma desde una foto queda lista', msg.startsWith('Lista.'), msg);
    if (dev.startsWith('iPad')) await page.screenshot({ path: path.join(OUT, 'imagenes-ipad-editor.png') });
    check('sin errores de JavaScript', errs.length === 0, errs);
    await ctx.close();
  }
  await b.close();
});
