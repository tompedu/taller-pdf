// App instalable (PWA): manifiesto, service worker, uso sin conexión, recibir archivos compartidos (Android),
// aviso de instalación en iPad, iPhone y Android, y descargar desde la app instalada en iPad.
const { chromium, devices } = require('playwright'); const path = require('path');
const { check, ejecutar } = require('./comprobar');
const D = path.join(__dirname, 'fixtures'), U = 'http://127.0.0.1:8765/', OUT = path.join(__dirname, 'out');
const MOCK = `window.AutoScript = { setAppName(){}, cargarAppAfirma(){}, sign(){} };`;

ejecutar('PWA y sin conexión', async () => {
  const b = await chromium.launch();

  console.log('== Ordenador: instalable y sin conexión');
  { const ctx = await b.newContext({ ...devices['Desktop Chrome'] }); const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 160)); });
    await page.route('**/vendor/autoscript.js', r => r.fulfill({ body: MOCK, contentType: 'application/javascript' }));
    await page.goto(U); await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 20000 });
    const cdp = await ctx.newCDPSession(page);
    const man = await cdp.send('Page.getAppManifest'); check('manifiesto sin errores', man.errors.length === 0, man.errors);
    const inst = (await cdp.send('Page.getInstallabilityErrors')).installabilityErrors; check('la app se puede instalar', inst.length === 0, inst);
    const cache = await page.evaluate(async () => { const k = (await caches.keys()).find(x => x.startsWith('taller-pdf-')); return k ? (await (await caches.open(k)).keys()).length : 0; });
    check('el service worker guarda la app para usarla sin conexión', cache > 40, cache);
    await page.unroute('**/vendor/autoscript.js');
    await ctx.setOffline(true); await page.reload(); await page.waitForTimeout(800);
    const tareas = await page.locator('.tcard').count();
    check('sin conexión se abre con las 18 tareas', await page.title() === 'Taller PDF' && tareas === 18, tareas);
    await page.setInputFiles('.fileIn >> nth=0', path.join(D, 'test-a.pdf')); await page.waitForSelector('.card canvas, .card img', { timeout: 15000 });
    const n = await page.locator('.card').count(); check('sin conexión abre un PDF de 3 páginas', n === 3, n);
    await page.click('#mEdit'); await page.waitForSelector('.epage canvas', { timeout: 15000 }); check('sin conexión el editor pinta las páginas', true);
    // compartir con la app (Android): POST simulado al service worker
    await ctx.setOffline(false);
    const r = await page.evaluate(async () => { const fd = new FormData(); fd.append('files', new File([await (await fetch('icons/icon-192.png')).blob()], 'foto prueba.png', { type: 'image/png' })); const res = await fetch('compartir', { method: 'POST', body: fd }); return res.url; });
    check('compartir con la app redirige a ?compartido', r === U + '?compartido=1', r);
    await page.goto(U + '?compartido=1'); await page.waitForTimeout(2500);
    const visto = await page.evaluate(() => ({ url: location.href, pages: document.querySelectorAll('#vPages .vslot').length, ver: document.getElementById('mView').getAttribute('aria-pressed') === 'true' }));
    check('el archivo compartido se abre en Ver y la dirección queda limpia', visto.url === U && visto.pages === 1 && visto.ver, visto);
    check('sin errores de JavaScript', errs.length === 0, errs); await ctx.close(); }

  // iPad (Safari), iPhone y Android: aviso de instalación y firma con certificado desactivada
  for (const dev of ['iPad Pro 11', 'iPhone 13', 'Pixel 7']) {
    console.log('== ' + dev);
    const ctx = await b.newContext({ ...devices[dev] }); const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.route('**/vendor/autoscript.js', r => r.fulfill({ body: MOCK, contentType: 'application/javascript' }));
    await page.goto(U); await page.waitForTimeout(600);
    const tag = dev.replace(/ /g, '');
    check('la portada ofrece instalar la app', await page.isVisible('#instCard'));
    await page.screenshot({ path: path.join(OUT, 'pwa-' + tag + '-portada.png') });
    await page.click('#instBtn'); await page.waitForTimeout(300); await page.screenshot({ path: path.join(OUT, 'pwa-' + tag + '-pasos.png') });
    await page.click('#instOk');
    await page.setInputFiles('.fileIn >> nth=0', path.join(D, 'test-a.pdf')); await page.waitForTimeout(1500);
    await page.click('#bHome'); await page.waitForTimeout(300); await page.click('[data-task=cert]'); await page.waitForTimeout(300);
    const aviso = await page.textContent('#afirmaOff');
    check('la firma con certificado avisa de que necesita un ordenador', aviso.includes('solo existe') && await page.isDisabled('#certNext'), aviso.slice(0, 60));
    check('sin errores de JavaScript', errs.length === 0, errs); await ctx.close();
  }

  console.log('== iPad con la app instalada: descargar abre la hoja de compartir');
  { const ctx = await b.newContext({ ...devices['iPad Pro 11'] }); const page = await ctx.newPage();
    await page.addInitScript(() => { Object.defineProperty(navigator, 'standalone', { get: () => true }); navigator.canShare = () => true; navigator.share = async d => { window.__shared = d.files[0].name + ' ' + d.files[0].type; }; });
    await page.route('**/vendor/autoscript.js', r => r.fulfill({ body: MOCK, contentType: 'application/javascript' }));
    await page.goto(U); await page.waitForTimeout(500);
    check('instalada, ya no ofrece instalarla', !(await page.isVisible('#instCard')));
    await page.setInputFiles('.fileIn >> nth=0', path.join(D, 'test-a.pdf')); await page.waitForTimeout(1500);
    await page.click('#bDownload'); await page.waitForSelector('#shareModal:not([hidden])', { timeout: 15000 }); await page.screenshot({ path: path.join(OUT, 'pwa-ipad-descargar.png') });
    await page.click('#shareOk'); await page.waitForTimeout(400);
    const sh = await page.evaluate(() => window.__shared);
    check('«Descargar» pasa el PDF a la hoja del sistema', sh === 'test-a.pdf application/pdf', sh);
    await ctx.close(); }
  await b.close();
});
