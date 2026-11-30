// Accesos directos del icono de la app (manifest › shortcuts): ?accion=escanear|firmar|unir|editar
const { chromium, devices } = require('playwright'); const path = require('path');
const { check, ejecutar } = require('./comprobar');
const D = path.join(__dirname, 'fixtures'), U = 'http://127.0.0.1:8765/';

ejecutar('Accesos directos', async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 7'] }); const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', e => errs.push(e.message));

  await page.goto(U); await page.waitForTimeout(500);
  const cdp = await ctx.newCDPSession(page); const m = await cdp.send('Page.getAppManifest');
  check('manifiesto sin errores', m.errors.length === 0, m.errors);
  const sc = JSON.parse(m.data).shortcuts.map(s => s.url).join(' ');
  check('cuatro accesos directos', sc === './?accion=escanear ./?accion=firmar ./?accion=unir ./?accion=editar', sc);

  // [acción, archivos que se eligen, título del aviso, páginas esperadas, ¿se abre la firma?, ¿queda en Editar?]
  const casos = [
    ['escanear'],
    ['firmar', ['test-a.pdf'], 'Firmar un PDF', 3, true, true],
    ['unir', ['test-a.pdf', 'test-b.pdf'], 'Unir varios PDF', 5, false, false],
    ['editar', ['test-a.pdf'], 'Editar un PDF', 3, false, true],
  ];
  for (const [acc, files, titulo, paginas, firma, editar] of casos) {
    console.log('== ' + acc);
    await page.goto(U + '?accion=' + acc); await page.waitForTimeout(700);
    check('?accion=' + acc + ' limpia la dirección', page.url() === U, page.url());
    if (!files) { check('?accion=escanear abre el escáner', await page.isVisible('#scanModal')); continue; }
    check('pide elegir el archivo con un botón', await page.isVisible('#taskModal') && await page.textContent('#taskTitle') === titulo, await page.textContent('#taskTitle'));
    const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.click('#taskGo')]);
    check('el selector admite varios archivos', fc.isMultiple());
    await fc.setFiles(files.map(f => path.join(D, f))); await page.waitForTimeout(1800);
    const n = await page.evaluate(() => document.querySelectorAll('.card, .epage').length);
    check(files.length + ' archivo(s) → ' + paginas + ' páginas', n === paginas, n);
    check(firma ? 'se abre la firma a mano' : 'no se abre la firma', await page.isVisible('#sigModal') === firma);
    check(editar ? 'queda en Editar' : 'queda en Organizar', (await page.getAttribute('#mEdit', 'aria-pressed') === 'true') === editar);
    if (acc === 'firmar') await page.screenshot({ path: path.join(__dirname, 'out', 'accesos-firmar.png') });
  }
  check('sin errores de JavaScript', errs.length === 0, errs);
  await b.close();
});
