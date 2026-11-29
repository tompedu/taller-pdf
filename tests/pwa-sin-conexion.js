const { chromium, devices } = require('playwright'); const path = require('path'); const D = path.join(__dirname, 'fixtures'); const U = 'http://127.0.0.1:8765/';
const MOCK = `window.AutoScript = { setAppName(){}, cargarAppAfirma(){}, sign(){} };`;
(async () => {
  const b = await chromium.launch();
  // 1) escritorio: manifiesto, instalabilidad, SW y modo sin conexión
  { const ctx = await b.newContext({ ...devices['Desktop Chrome'] }); const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 160)); });
    await page.route('**/vendor/autoscript.js', r => r.fulfill({ body: MOCK, contentType: 'application/javascript' }));
    await page.goto(U); await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 20000 });
    const cdp = await ctx.newCDPSession(page);
    const man = await cdp.send('Page.getAppManifest'); console.log('manifest errors', man.errors);
    console.log('installability', JSON.stringify((await cdp.send('Page.getInstallabilityErrors')).installabilityErrors));
    console.log('cached', await page.evaluate(async () => { const k = (await caches.keys()).find(x => x.startsWith('taller-pdf-')); return k + ' ' + (await (await caches.open(k)).keys()).length; }));
    await ctx.unroute('**/vendor/autoscript.js').catch(() => {}); await page.unroute('**/vendor/autoscript.js');
    await ctx.setOffline(true); await page.reload(); await page.waitForTimeout(800);
    console.log('offline title', await page.title(), 'tools', await page.locator('.tcard').count());
    await page.setInputFiles('.fileIn >> nth=0', path.join(D, 'test-a.pdf')); await page.waitForSelector('.card canvas, .card img', { timeout: 15000 });
    console.log('offline pdf pages', await page.locator('.card').count());
    await page.click('#mEdit'); await page.waitForSelector('.epage canvas', { timeout: 15000 }); console.log('offline edit render ok');
    // compartir (Android): POST simulado al service worker
    await ctx.setOffline(false);
    const r = await page.evaluate(async () => { const fd = new FormData(); fd.append('files', new File([await (await fetch('icons/icon-192.png')).blob()], 'foto prueba.png', { type: 'image/png' })); const res = await fetch('compartir', { method: 'POST', body: fd }); return res.url; });
    console.log('share redirect', r);
    await page.goto(U + '?compartido=1'); await page.waitForTimeout(2500);
    console.log('after share url', page.url(), 'pages', await page.locator('#grid .card, #vPages .vslot').count(), 'modo Ver', await page.getAttribute('#mView', 'aria-pressed'), await page.$$eval('.toast', t => t.map(x => x.textContent)));
    console.log('errors', errs); await ctx.close(); }
  // 2) iPad (Safari) y Android: aviso de instalación y pasos
  for (const dev of ['iPad Pro 11', 'iPhone 13', 'Pixel 7']) {
    const ctx = await b.newContext({ ...devices[dev] }); const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.route('**/vendor/autoscript.js', r => r.fulfill({ body: MOCK, contentType: 'application/javascript' }));
    await page.goto(U); await page.waitForTimeout(600);
    const tag = dev.replace(/ /g, '');
    console.log(dev, 'card visible', await page.isVisible('#instCard'));
    await page.screenshot({ path: 'v17-' + tag + '-home.png' });
    await page.click('#instBtn'); await page.waitForTimeout(300); await page.screenshot({ path: 'v17-' + tag + '-steps.png' });
    await page.click('#instOk');
    // tarjeta de certificado en móvil
    await page.setInputFiles('.fileIn >> nth=0', path.join(D, 'test-a.pdf')); await page.waitForTimeout(1500);
    await page.click('#bHome'); await page.waitForTimeout(300); await page.click('[data-task=cert]'); await page.waitForTimeout(300);
    console.log(dev, 'cert msg', (await page.textContent('#afirmaOff')).slice(0, 60), 'disabled', await page.isDisabled('#certNext'));
    console.log('errors', errs); await ctx.close();
  }
  // 3) app instalada en iPad: descargar abre la hoja de compartir
  { const ctx = await b.newContext({ ...devices['iPad Pro 11'] }); const page = await ctx.newPage();
    await page.addInitScript(() => { Object.defineProperty(navigator, 'standalone', { get: () => true }); navigator.canShare = () => true; navigator.share = async d => { window.__shared = d.files[0].name + ' ' + d.files[0].type + ' ' + d.files[0].size; }; });
    await page.route('**/vendor/autoscript.js', r => r.fulfill({ body: MOCK, contentType: 'application/javascript' }));
    await page.goto(U); await page.waitForTimeout(500);
    console.log('standalone card visible', await page.isVisible('#instCard'));
    await page.setInputFiles('.fileIn >> nth=0', path.join(D, 'test-a.pdf')); await page.waitForTimeout(1500);
    await page.click('#bDownload'); await page.waitForSelector('#shareModal:not([hidden])', { timeout: 15000 }); await page.screenshot({ path: path.join(__dirname, 'out', 'v17-ipad-share.png') });
    await page.click('#shareOk'); await page.waitForTimeout(400); console.log('shared', await page.evaluate(() => window.__shared));
    await ctx.close(); }
  await b.close();
})();
