// Compartir en el ordenador (hoja propia + «Más aplicaciones» del sistema) y en Android (hoja del sistema).
// La hoja del sistema se simula con un navigator.share falso.
const { chromium, devices } = require('playwright'); const path = require('path');
const { check, ejecutar } = require('./comprobar');
const D = path.join(__dirname, 'fixtures'), U = 'http://127.0.0.1:8765/';
const SHARE = () => { navigator.canShare = () => true; navigator.share = async d => { (window.__shared = window.__shared || []).push(d.files.map(f => f.name).join(', ')); }; };
const SIN_SHARE = () => { delete Navigator.prototype.share; delete Navigator.prototype.canShare; };

ejecutar('Compartir', async () => {
  const b = await chromium.launch();

  console.log('== Ordenador con hoja del sistema');
  { const ctx = await b.newContext({ ...devices['Desktop Chrome'], acceptDownloads: true }); const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.addInitScript(SHARE); await page.goto(U); await page.waitForTimeout(400);
    await page.setInputFiles('.fileIn >> nth=0', path.join(D, 'test-a.pdf')); await page.waitForTimeout(1500);
    await page.click('#bShare'); await page.waitForTimeout(800);
    check('«Compartir» abre la hoja propia con «Más aplicaciones»', await page.isVisible('#shareAlt') && await page.isVisible('#shareMore'));
    check('…y no comparte nada todavía', await page.evaluate(() => window.__shared) === undefined);
    await page.screenshot({ path: path.join(__dirname, 'out', 'compartir-escritorio.png') });
    await page.click('#shareMore'); await page.waitForTimeout(400);
    const sh = await page.evaluate(() => window.__shared);
    check('«Más aplicaciones» pasa el PDF al sistema y cierra la hoja', JSON.stringify(sh) === '["test-a.pdf"]' && await page.isHidden('#shareAlt'), sh);
    // separar en páginas sueltas y compartirlas
    await page.click('#tSplit'); await page.evaluate(() => { const r = document.querySelector('input[name=sm][value=every]'); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); const n = document.getElementById('everyN'); n.value = '1'; n.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.evaluate(() => { window.__shared = []; }); await page.click('#bSplitShare'); await page.waitForTimeout(2500);
    const nombre = await page.textContent('#shareAltName');
    check('separar: la hoja ofrece un ZIP con las partes', nombre === 'test-a_separado.zip', nombre);
    await page.click('#shareMore'); await page.waitForTimeout(400);
    const partes = await page.evaluate(() => window.__shared);
    check('…y al sistema le pasa las 3 páginas por separado', JSON.stringify(partes) === '["test-a_p1.pdf, test-a_p2.pdf, test-a_p3.pdf"]', partes);
    check('sin errores de JavaScript', errs.length === 0, errs); await ctx.close(); }

  console.log('== Ordenador sin hoja del sistema');
  { const ctx = await b.newContext({ ...devices['Desktop Chrome'] }); const page = await ctx.newPage();
    await page.addInitScript(SIN_SHARE); await page.goto(U); await page.waitForTimeout(400);
    await page.setInputFiles('.fileIn >> nth=0', path.join(D, 'test-a.pdf')); await page.waitForTimeout(1500);
    await page.click('#bShare'); await page.waitForTimeout(800);
    check('la hoja propia se abre sin «Más aplicaciones»', await page.isVisible('#shareAlt') && !(await page.isVisible('#shareMore'))); await ctx.close(); }

  console.log('== Android');
  { const ctx = await b.newContext({ ...devices['Pixel 7'] }); const page = await ctx.newPage();
    await page.addInitScript(SHARE); await page.goto(U); await page.waitForTimeout(400);
    await page.setInputFiles('.fileIn >> nth=0', path.join(D, 'test-a.pdf')); await page.waitForTimeout(1500);
    await page.click('#bShare'); await page.waitForTimeout(1200);
    const sh = await page.evaluate(() => window.__shared);
    check('«Compartir» va directo a la hoja del sistema', !(await page.isVisible('#shareAlt')) && JSON.stringify(sh) === '["test-a.pdf"]', sh); await ctx.close(); }

  await b.close();
});
