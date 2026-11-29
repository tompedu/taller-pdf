const { chromium, devices } = require('playwright'); const path = require('path'); const D = path.join(__dirname, 'fixtures'); const U = 'http://127.0.0.1:8765/';
const MOCK = () => { navigator.canShare = () => true; navigator.share = async d => { (window.__shared = window.__shared || []).push(d.files.map(f => f.name).join(', ')); }; };
(async () => {
  const b = await chromium.launch();
  { const ctx = await b.newContext({ ...devices['Desktop Chrome'], acceptDownloads: true }); const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.addInitScript(MOCK); await page.goto(U); await page.waitForTimeout(400);
    await page.setInputFiles('.fileIn >> nth=0', path.join(D, 'test-a.pdf')); await page.waitForTimeout(1500);
    await page.click('#bShare'); await page.waitForTimeout(800);
    console.log('desktop+share: sheet', await page.isVisible('#shareAlt'), 'more', await page.isVisible('#shareMore'), await page.textContent('#shareMoreSub'), 'shared before', await page.evaluate(() => window.__shared));
    await page.screenshot({ path: path.join(__dirname, 'out', 'v21-desk.png') });
    await page.click('#shareMore'); await page.waitForTimeout(400); console.log('  after más apps', await page.evaluate(() => window.__shared), 'sheet closed', await page.isHidden('#shareAlt'));
    await page.click('#tSplit'); await page.evaluate(() => { const r = document.querySelector('input[name=sm][value=every]'); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); const n = document.getElementById('everyN'); n.value = '1'; n.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.evaluate(() => { window.__shared = []; }); await page.click('#bSplitShare'); await page.waitForTimeout(2500);
    console.log('  split card', await page.textContent('#shareAltName'), '|', await page.textContent('#shareAltMeta'));
    await page.click('#shareMore'); await page.waitForTimeout(400); console.log('  split system', await page.evaluate(() => window.__shared));
    console.log('  errors', errs); await ctx.close(); }
  { const ctx = await b.newContext({ ...devices['Desktop Chrome'] }); const page = await ctx.newPage();
    await page.addInitScript(() => { delete Navigator.prototype.share; delete Navigator.prototype.canShare; }); await page.goto(U); await page.waitForTimeout(400);
    await page.setInputFiles('.fileIn >> nth=0', path.join(D, 'test-a.pdf')); await page.waitForTimeout(1500);
    await page.click('#bShare'); await page.waitForTimeout(800); console.log('desktop sin share: sheet', await page.isVisible('#shareAlt'), 'more', await page.isVisible('#shareMore')); await ctx.close(); }
  { const ctx = await b.newContext({ ...devices['Pixel 7'] }); const page = await ctx.newPage();
    await page.addInitScript(MOCK); await page.goto(U); await page.waitForTimeout(400);
    await page.setInputFiles('.fileIn >> nth=0', path.join(D, 'test-a.pdf')); await page.waitForTimeout(1500);
    await page.click('#bShare'); await page.waitForTimeout(1200); console.log('android: sheet', await page.isVisible('#shareAlt'), 'shared', await page.evaluate(() => window.__shared)); await ctx.close(); }
  await b.close();
})();
