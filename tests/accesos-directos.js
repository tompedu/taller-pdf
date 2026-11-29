const { chromium, devices } = require('playwright'); const path = require('path'); const D = path.join(__dirname, 'fixtures'); const U = 'http://127.0.0.1:8765/';
const MOCK = `window.AutoScript = { setAppName(){}, cargarAppAfirma(){}, sign(){} };`;
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 7'] }); const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', e => errs.push(e.message));

  await page.goto(U); await page.waitForTimeout(500);
  const cdp = await ctx.newCDPSession(page); const m = await cdp.send('Page.getAppManifest');
  console.log('manifest errors', m.errors, 'shortcuts', JSON.parse(m.data).shortcuts.map(s => s.short_name + ' ' + s.url).join(' | '));
  for (const [acc, files] of [['escanear'], ['firmar', ['test-a.pdf']], ['unir', ['test-a.pdf', 'test-b.pdf']], ['editar', ['test-a.pdf']]]) {
    await page.goto(U + '?accion=' + acc); await page.waitForTimeout(700);
    console.log('==', acc, 'url', page.url().replace(U, '/'), 'scanner', await page.isVisible('#scanModal'), 'taskModal', await page.isVisible('#taskModal'));
    if (!files) continue;
    console.log('  ', await page.textContent('#taskTitle'), '/', await page.textContent('#taskGo'));
    if (acc === 'firmar') await page.screenshot({ path: path.join(__dirname, 'out', 'v18-task.png') });
    const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.click('#taskGo')]);
    console.log('   multiple', fc.isMultiple()); await fc.setFiles(files.map(f => path.join(D, f))); await page.waitForTimeout(1800);
    console.log('   pages', await page.evaluate(() => document.querySelectorAll('.card, .epage').length), 'sigModal', await page.isVisible('#sigModal'), 'editBtn', await page.getAttribute('#mEdit', 'aria-pressed'));
    if (acc === 'firmar') await page.screenshot({ path: path.join(__dirname, 'out', 'v18-after-sign.png') });
  }
  console.log('errors', errs); await b.close();
})();
