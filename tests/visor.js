// Pruebas del modo Ver (visor): abrir en Ver, navegar, buscar, índice y paso a Editar conservando la página.
// Necesita el servidor local: npm run build && npm run serve
const { chromium, devices } = require('playwright'); const path = require('path'); const fs = require('fs');
const { PDFDocument, StandardFonts, PDFName, PDFHexString } = require('@cantoo/pdf-lib');
const U = 'http://127.0.0.1:8765/', OUT = path.join(__dirname, 'out');
// AutoFirma simulada: guarda lo que recibe y devuelve el mismo PDF con una marca de firma más (/ByteRange)
const MOCK = `window.__signs = []; window.AutoScript = { setAppName(){}, cargarAppAfirma(){}, sign(b64, alg, fmt, params, ok) {
  const out = btoa(atob(b64) + String.fromCharCode(10) + '%/ByteRange [0 0 0 0]' + String.fromCharCode(10)); window.__signs.push({ inp: b64, out, params }); setTimeout(() => ok(out), 50); } };`;
// el sistema operativo entrega el archivo por launchQueue («Abrir con › Taller PDF»): se simula aquí
const LQ = `Object.defineProperty(window, 'launchQueue', { configurable: true, value: { setConsumer(fn) { window.__lq = fn; } } });`;
let fails = 0;
const check = (name, ok, extra) => { console.log((ok ? '  ok   ' : '  FALLO ') + name + (extra !== undefined ? ' → ' + JSON.stringify(extra) : '')); if (!ok) fails++; };

async function makePdf() {
  // 6 páginas con texto y un índice (marcadores) que apunta a las páginas 1, 3 y 5
  const doc = await PDFDocument.create(), font = await doc.embedFont(StandardFonts.Helvetica), bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const titles = ['Introducción', 'Contexto del centro', 'Medidas ordinarias', 'Medidas específicas', 'Evaluación', 'Anexos'];
  const pages = titles.map((t, i) => {
    const p = doc.addPage([595.28, 841.89]);
    p.drawText((i + 1) + '. ' + t, { x: 60, y: 760, size: 24, font: bold });
    p.drawText('Plan de atención a la diversidad · página ' + (i + 1) + ' de 6', { x: 60, y: 730, size: 11, font });
    for (let l = 0; l < 14; l++) p.drawText('Texto de ejemplo para la línea ' + (l + 1) + ' de esta página del documento.', { x: 60, y: 690 - l * 22, size: 12, font });
    if (i === 3) p.drawText('Favorecer la inclusión y el máximo desarrollo de sus capacidades.', { x: 60, y: 340, size: 12, font });
    return p;
  });
  const ctx = doc.context, root = ctx.nextRef(), marks = [[0, 'Introducción'], [2, 'Medidas'], [4, 'Evaluación']], refs = marks.map(() => ctx.nextRef());
  marks.forEach(([pi, t], i) => {
    const d = { Title: PDFHexString.fromText(t), Parent: root, Dest: [pages[pi].ref, 'XYZ', null, null, null] };
    if (i > 0) d.Prev = refs[i - 1]; if (i < refs.length - 1) d.Next = refs[i + 1];
    ctx.assign(refs[i], ctx.obj(d));
  });
  ctx.assign(root, ctx.obj({ Type: 'Outlines', First: refs[0], Last: refs[refs.length - 1], Count: refs.length }));
  doc.catalog.set(PDFName.of('Outlines'), root);
  const bytes = await doc.save(); fs.writeFileSync(path.join(OUT, 'visor-indice.pdf'), bytes); return Buffer.from(bytes).toString('base64');
}
const fileJs = `(b64, name) => { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new File([u], name, { type: 'application/pdf' }); }`;
const st = page => page.evaluate(() => ({
  mode: ['mView', 'mOrg', 'mEdit'].find(id => document.getElementById(id).getAttribute('aria-pressed') === 'true'),
  view: !document.getElementById('viewView').hidden, page: document.getElementById('vPage').value, total: document.getElementById('vTotal').textContent
}));
const editPage = page => page.evaluate(() => { const s = document.querySelector('#strip .sitem[aria-current="true"] .sn'); return s && s.textContent; });

(async () => {
  const b64 = await makePdf(); const b = await chromium.launch();

  /* ===== escritorio ===== */
  {
    console.log('== Escritorio');
    const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', e => errs.push(e.message)); await page.addInitScript(MOCK); await page.addInitScript(LQ);
    await page.route('**/vendor/autoscript.js', r => r.fulfill({ body: '', contentType: 'application/javascript' }));
    await page.goto(U); await page.waitForTimeout(400);

    // 1. abrir desde el sistema (launchQueue) → modo Ver en la página 1
    await page.evaluate(`(async () => { const f = (${fileJs})(${JSON.stringify(b64)}, 'Plan de atención.pdf'); await window.__lq({ files: [{ getFile: async () => f }] }); })()`);
    await page.waitForTimeout(1500);
    let s = await st(page);
    check('abre en Ver desde «Abrir con»', s.mode === 'mView' && s.view, s);
    check('empieza en la página 1 de 6', s.page === '1' && s.total === '/ 6', s);
    check('pinta la primera página', await page.evaluate(() => !!document.querySelector('#vPages .vslot .vpage canvas')));
    check('miniaturas en el panel lateral', await page.locator('#vThumbs .sitem').count() === 6);
    await page.screenshot({ path: path.join(OUT, 'visor-escritorio.png') });

    // 2. navegar
    await page.click('#vNext'); await page.click('#vNext'); s = await st(page); check('siguiente ×2 → página 3', s.page === '3', s.page);
    await page.keyboard.press('ArrowRight'); s = await st(page); check('→ → página 4', s.page === '4', s.page);
    await page.keyboard.press('PageUp'); s = await st(page); check('RePág → página 3', s.page === '3', s.page);
    await page.keyboard.press('End'); s = await st(page); check('Fin → página 6', s.page === '6', s.page);
    await page.keyboard.press('Home'); s = await st(page); check('Inicio → página 1', s.page === '1', s.page);
    await page.fill('#vPage', '5'); await page.press('#vPage', 'Enter'); await page.waitForTimeout(300); s = await st(page);
    const top5 = await page.evaluate(() => document.querySelectorAll('#vPages .vslot')[4].getBoundingClientRect().top);
    check('campo de página «5» + Intro → página 5 arriba', s.page === '5' && top5 > 0 && top5 < 200, { page: s.page, top5 });
    await page.click('[data-vt="more"]'); await page.waitForTimeout(100);
    check('«…» abre el resto de herramientas', await page.isVisible('#vMore') && await page.locator('#vMore [data-vt]').count() >= 6);
    await page.keyboard.press('Escape'); check('Esc cierra el menú', !(await page.isVisible('#vMore')));

    // 3. zoom, ajuste, giro y doble página
    const z0 = await page.textContent('#vzLbl');
    await page.keyboard.press('Control+='); const z1 = await page.textContent('#vzLbl');
    check('Ctrl + acerca', parseInt(z1) > parseInt(z0), [z0, z1]);
    await page.keyboard.press('Control+-'); await page.keyboard.press('Control+-'); const z2 = await page.textContent('#vzLbl');
    check('Ctrl − aleja', parseInt(z2) < parseInt(z1), [z1, z2]);
    await page.keyboard.press('Control+0'); check('Ctrl 0 ajusta al ancho', await page.getAttribute('#vFitW', 'aria-pressed') === 'true' && await page.textContent('#vzLbl') === z0);
    await page.click('#vFitP'); const zp = await page.textContent('#vzLbl'); check('ajustar a la página reduce el zoom', parseInt(zp) < parseInt(z0), zp);
    s = await st(page); check('el zoom conserva la página', s.page === '5', s.page);
    await page.click('#vRot'); const rot = await page.evaluate(() => { const r = document.querySelectorAll('#vPages .vslot')[0].getBoundingClientRect(); return r.width > r.height; });
    check('girar la vista pone las páginas en horizontal', rot);
    await page.click('#vRot'); await page.click('#vRot'); await page.click('#vRot');
    await page.click('#vFitW'); await page.click('#vDouble'); await page.waitForTimeout(200);
    const dbl = await page.evaluate(() => { const a = document.querySelectorAll('#vPages .vslot'); return Math.abs(a[0].getBoundingClientRect().top - a[1].getBoundingClientRect().top) < 2; });
    check('doble página: dos páginas por fila', dbl);
    await page.screenshot({ path: path.join(OUT, 'visor-doble-pagina.png') });
    await page.click('#vDouble');

    // 4. índice
    check('pestaña Índice visible (el PDF tiene marcadores)', await page.isVisible('#vpOutline'));
    await page.click('#vpOutline'); await page.waitForTimeout(150);
    await page.click('#vOut button:text("Evaluación")'); await page.waitForTimeout(250); s = await st(page); check('índice «Evaluación» → página 5', s.page === '5', s.page);
    await page.click('#vOut button:text("Medidas")'); await page.waitForTimeout(250); s = await st(page); check('índice «Medidas» → página 3', s.page === '3', s.page);
    await page.screenshot({ path: path.join(OUT, 'visor-indice.png') });

    // 5. buscar (sin tildes también encuentra)
    await page.keyboard.press('Control+f'); await page.waitForTimeout(100);
    check('Ctrl+F abre Buscar con el cursor en el campo', await page.isVisible('#vsSearch') && await page.evaluate(() => document.activeElement.id === 'vsInput'));
    await page.keyboard.type('inclusion'); await page.waitForTimeout(1200);
    s = await st(page);
    check('encuentra «inclusión» en la página 4', (await page.textContent('#vsMeta')).includes('1 resultado') && s.page === '4', { meta: await page.textContent('#vsMeta'), page: s.page });
    check('resultado con contexto', (await page.textContent('#vRes')).includes('máximo desarrollo'));
    check('resaltado en la página', await page.locator('.vslot .vhl.cur').count() >= 1);
    await page.screenshot({ path: path.join(OUT, 'visor-buscar.png') });
    await page.fill('#vsInput', 'de 6'); await page.waitForTimeout(1200);
    const nres = await page.locator('#vRes button').count(); check('«de 6» aparece una vez en cada página', nres === 6, nres);
    await page.press('#vsInput', 'Enter'); await page.press('#vsInput', 'Enter'); s = await st(page);
    check('Intro va al siguiente resultado', s.page === '3' && (await page.textContent('#vsMeta')).startsWith('3 de'), { page: s.page, meta: await page.textContent('#vsMeta') });

    // 6. pasar a Editar conservando la página, con la herramienta elegida
    await page.fill('#vPage', '4'); await page.press('#vPage', 'Enter'); await page.waitForTimeout(200);
    await page.click('[data-vt="highlight"]'); await page.waitForTimeout(600);
    s = await st(page);
    check('«Resaltar» entra en Editar', s.mode === 'mEdit', s.mode);
    check('…con la herramienta Resaltar activa', await page.getAttribute('#dock .tool[data-tool="highlight"]', 'aria-pressed') === 'true');
    check('…en la página 4', await editPage(page) === '4', await editPage(page));
    await page.screenshot({ path: path.join(OUT, 'visor-a-editar.png') });
    await page.click('#mView'); await page.waitForTimeout(400); s = await st(page);
    check('volver a Ver mantiene la página 4', s.mode === 'mView' && s.page === '4', s);
    await page.keyboard.press('Escape'); await page.keyboard.press('e'); await page.waitForTimeout(400); s = await st(page);
    check('tecla E → Editar en la página 4', s.mode === 'mEdit' && await editPage(page) === '4', { mode: s.mode, p: await editPage(page) });
    await page.click('#mOrg'); await page.waitForTimeout(300); await page.click('#mView'); await page.waitForTimeout(300); s = await st(page);
    check('Organizar → Ver mantiene la página', s.page === '4', s.page);
    // firma: en el ordenador la botonera lleva la firma con certificado; la firma a mano pasa al menú «…»
    const dockVis = await page.evaluate(() => [...document.querySelectorAll('#vDock [data-vt]')].filter(b => !b.hidden).map(b => b.dataset.vt).join());
    check('botonera: Editar, Firma digital, Resaltar, Texto, …', dockVis === 'edit,cert,highlight,text,more', dockVis);
    await page.click('#vDock [data-vt="cert"]'); await page.waitForTimeout(300); s = await st(page);
    check('«Firma digital» abre la firma con certificado sin salir de Ver', await page.isVisible('#certModal') && s.mode === 'mView' && !(await page.isDisabled('#certNext')), s.mode);
    await page.screenshot({ path: path.join(OUT, 'visor-firma-digital.png') });
    await page.click('#certNext'); await page.waitForTimeout(600); s = await st(page);
    const sello = await page.evaluate(() => { const el = document.querySelector('.epage .cst[data-id]'); const pg = el && el.closest('.epage'); return pg ? [...document.querySelectorAll('.epage')].indexOf(pg) + 1 : 0; });
    check('«Colocar el sello» → Editar con el sello en la página 4', s.mode === 'mEdit' && sello === 4, { mode: s.mode, sello });
    // arrastrar el sello de la página 4 a la 5
    const selloEn = () => page.evaluate(() => { const el = document.querySelector('.epage .cst[data-id]'); const pg = el && el.closest('.epage'); return { n: pg ? [...document.querySelectorAll('.epage')].indexOf(pg) + 1 : 0, total: document.querySelectorAll('.epage .cst[data-id]').length }; });
    await page.evaluate(() => document.querySelector('.epage .cst[data-id]').scrollIntoView({ block: 'center' })); await page.waitForTimeout(500);
    const from = await page.evaluate(() => { const r = document.querySelector('.epage .cst[data-id]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    const toY = await page.evaluate(() => document.querySelectorAll('.epage')[4].getBoundingClientRect().top + 90);
    await page.mouse.move(from.x, from.y); await page.mouse.down();
    for (let i = 1; i <= 12; i++) await page.mouse.move(from.x - i * 10, from.y + (toY - from.y) * i / 12);
    await page.mouse.up(); await page.waitForTimeout(300);
    let en = await selloEn(); check('el sello se puede arrastrar a la página 5', en.n === 5 && en.total === 1, en);
    await page.screenshot({ path: path.join(OUT, 'editar-sello-otra-pagina.png') });
    await page.keyboard.press('Control+z'); await page.waitForTimeout(300); en = await selloEn();
    check('Deshacer lo devuelve a la página 4', en.n === 4 && en.total === 1, en);
    // «Insertar y firmar»: se firma en el momento, sin esperar a descargar
    const firmar = async () => {
      await page.evaluate(() => document.querySelector('.epage .cst[data-id]').scrollIntoView({ block: 'center' })); await page.waitForTimeout(300);
      const c = await page.evaluate(() => { const r = document.querySelector('.epage .cst[data-id]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
      await page.mouse.click(c.x, c.y); await page.waitForTimeout(200);
      const n = await page.evaluate(() => window.__signs.length);
      await page.click('#ftb [data-signnow]'); await page.waitForFunction(k => window.__signs.length > k && !document.querySelector('.epage .cst[data-id]'), n, { timeout: 15000 }); await page.waitForTimeout(800);
    };
    const firmas = () => page.evaluate(() => { const name = document.getElementById('certMiniName').textContent, info = document.getElementById('certMiniInfo').textContent;
      return { sigs: !document.getElementById('sCert').hidden && name === 'PDF firmado' ? parseInt(info, 10) : 0, sellos: document.querySelectorAll('.epage .cst[data-id]').length, paginas: document.querySelectorAll('.epage').length, name, info }; });
    await firmar(); let f = await firmas();
    check('«Insertar y firmar» firma al momento con el sello en la página 4', f.sigs === 1 && f.sellos === 0 && f.paginas === 6 && await page.evaluate(() => /signaturePage=4/.test(window.__signs[0].params)), f);
    await page.screenshot({ path: path.join(OUT, 'editar-firmado.png') });
    // segunda firma: se firma el PDF ya firmado tal cual, sin rehacerlo, para conservar la primera
    await page.click('#dock .tool[data-tool="cert"]'); await page.waitForTimeout(300);
    check('el diálogo ofrece colocar otro sello', await page.textContent('#certNext') === 'Colocar el sello');
    await page.click('#certNext'); await page.waitForTimeout(600);
    await firmar(); f = await firmas();
    check('se puede añadir una segunda firma', f.sigs === 2 && f.info === '2 firmas digitales', f);
    check('la segunda firma se hace sobre el PDF ya firmado', await page.evaluate(() => window.__signs[1].inp === window.__signs[0].out));
    // descargar entrega exactamente el PDF firmado
    const bajar = async () => { const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#bDownload')]); return { name: dl.suggestedFilename(), b64: require('fs').readFileSync(await dl.path()).toString('base64') }; };
    let d = await bajar();
    check('«Descargar» entrega el PDF con las dos firmas', d.name === 'Plan de atención-firmado.pdf' && d.b64 === await page.evaluate(() => window.__signs[1].out), d.name);
    // seguir editando: avisa de que las firmas se quitarán; Deshacer las recupera
    await page.click('#dock .tool[data-tool="text"]'); await page.evaluate(() => document.querySelector('.epage').scrollIntoView({ block: 'start' })); await page.waitForTimeout(300);
    const p1 = await page.evaluate(() => { const r = document.querySelector('.epage').getBoundingClientRect(); return { x: r.x + 80, y: r.y + 80 }; });
    await page.mouse.click(p1.x, p1.y); await page.keyboard.type('Visto'); await page.keyboard.press('Escape'); await page.click('#dock .tool[data-tool="select"]');
    await page.waitForTimeout(600); f = await firmas();
    check('editar un PDF firmado avisa de que las firmas se quitarán', f.sigs === 0 && await page.textContent('#certMiniName') === 'Las firmas se quitarán', f);
    d = await bajar(); check('al descargarlo ya no lleva firmas', d.name === 'Plan de atención.pdf' && !Buffer.from(d.b64, 'base64').toString('latin1').includes('/ByteRange'), d.name);
    await page.keyboard.press('Control+z'); await page.waitForTimeout(400); f = await firmas();
    check('Deshacer recupera el PDF con sus dos firmas', f.sigs === 2, f);
    // «Firma digital» en la barra de Editar, la segunda después de «Mover»
    const tools = await page.evaluate(() => [...document.querySelectorAll('#dock .tool')].filter(b => !b.hidden).map(b => b.dataset.tool).slice(0, 3).join());
    check('barra de Editar: Mover, Firma digital…', tools.startsWith('select,cert'), tools);
    await page.click('#dock .tool[data-tool="cert"]'); await page.waitForTimeout(300);
    check('«Firma digital» en Editar abre la firma con certificado', await page.isVisible('#certModal'));
    await page.screenshot({ path: path.join(OUT, 'editar-barra-firma-digital.png') });
    await page.click('#certCancel');
    await page.click('#certRemove').catch(() => { }); await page.waitForTimeout(200);
    await page.click('#mView'); await page.waitForTimeout(300);
    await page.click('[data-vt="more"]'); await page.waitForTimeout(100);
    const first = await page.evaluate(() => { const b = document.querySelector('#vMore [data-vt]'); return b && b.dataset.vt + ':' + b.textContent.trim(); });
    check('«…» empieza por «Firma a mano»', first === 'sign:Firma a mano', first);
    await page.click('#vMore [data-vt="sign"]'); await page.waitForTimeout(300);
    check('«Firma a mano» abre la firma en Editar', await page.isVisible('#sigModal') && (await st(page)).mode === 'mEdit');
    await page.keyboard.press('Escape');

    // 7. imprimir (se prepara en el propio navegador; el diálogo del sistema se simula)
    await page.click('#mView'); await page.evaluate(() => { window.__printed = 0; window.print = () => { window.__printed++; }; });
    await page.click('#bPrint'); await page.waitForFunction(() => window.__printed > 0, null, { timeout: 15000 }).catch(() => { });
    check('imprimir prepara las 6 páginas', await page.evaluate(() => window.__printed === 1 && document.querySelectorAll('#printArea .prpage img').length === 6));

    // 8. ninguna petición de red con el documento: solo el propio servidor
    const ext = []; page.on('request', r => { if (!r.url().startsWith(U) && !r.url().startsWith('blob:') && !r.url().startsWith('data:')) ext.push(r.url()); });
    await page.fill('#vsInput', 'texto'); await page.waitForTimeout(800);
    check('sin peticiones a otros dominios', ext.length === 0, ext);
    check('sin errores de JavaScript', errs.length === 0, errs);
    await ctx.close();
  }

  /* ===== portada: arrastrar → Ver; tarjetas → como antes; compartir (Android) → Ver ===== */
  {
    console.log('== Portada');
    const ctx = await b.newContext({ viewport: { width: 1280, height: 820 } }); const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', e => errs.push(e.message)); await page.addInitScript(MOCK);
    await page.goto(U); await page.waitForTimeout(400);
    await page.evaluate(`(() => { const f = (${fileJs})(${JSON.stringify(b64)}, 'arrastrado.pdf'); const dt = new DataTransfer(); dt.items.add(f); document.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true })); })()`);
    await page.waitForTimeout(1500); let s = await st(page);
    check('arrastrar un PDF a la portada → Ver', s.mode === 'mView' && s.page === '1', s);
    await page.goto(U); await page.waitForTimeout(400);
    const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.click('[data-task="organize"]')]);
    await fc.setFiles(path.join(OUT, 'visor-indice.pdf')); await page.waitForTimeout(1500); s = await st(page);
    check('tarjeta «Organizar páginas» sigue abriendo Organizar', s.mode === 'mOrg', s.mode);
    await page.goto(U); await page.waitForTimeout(400);
    const [fc2] = await Promise.all([page.waitForEvent('filechooser'), page.click('[data-task="sign"]')]);
    await fc2.setFiles(path.join(OUT, 'visor-indice.pdf')); await page.waitForTimeout(1500);
    check('tarjeta «Firmar a mano» sigue abriendo la firma', (await st(page)).mode === 'mEdit' && await page.isVisible('#sigModal'));
    // archivo compartido con la app en Android: el service worker lo deja en la caché y abre ?compartido
    await page.goto(U); await page.waitForTimeout(400);
    await page.evaluate(`(async () => { const f = (${fileJs})(${JSON.stringify(b64)}, 'compartido.pdf'); const c = await caches.open('taller-compartido'); await c.put('/compartido/1', new Response(f, { headers: { 'Content-Type': 'application/pdf', 'X-Nombre': 'compartido.pdf' } })); })()`);
    await page.goto(U + '?compartido=1'); await page.waitForTimeout(1800); s = await st(page);
    check('archivo compartido (Android) → Ver', s.mode === 'mView' && s.total === '/ 6', s);
    // «Abrir con › Taller PDF» entra por ?abrir: no se ve la portada mientras llega el archivo
    await page.addInitScript(LQ);
    await page.goto(U + '?abrir', { waitUntil: 'domcontentloaded' });
    const antes = await page.evaluate(() => ({ home: !!document.querySelector('#homeView').offsetParent, busy: getComputedStyle(document.querySelector('#busy')).display !== 'none', msg: document.querySelector('#busyMsg').textContent }));
    check('?abrir no enseña la portada y avisa de que se está abriendo', !antes.home && antes.busy && antes.msg === 'Abriendo el archivo…', antes);
    await page.screenshot({ path: path.join(OUT, 'visor-abriendo.png') });
    await page.waitForFunction(() => window.__lq);
    await page.evaluate(`(async () => { const f = (${fileJs})(${JSON.stringify(b64)}, 'Plan de atención.pdf'); await window.__lq({ files: [{ getFile: async () => f }] }); })()`);
    await page.waitForTimeout(1500); s = await st(page);
    const tras = await page.evaluate(() => ({ marca: document.documentElement.hasAttribute('data-abriendo'), busy: getComputedStyle(document.querySelector('#busy')).display !== 'none', url: location.search }));
    check('?abrir → directo a Ver, sin la marca ni el aviso', s.mode === 'mView' && s.page === '1' && !tras.marca && !tras.busy && tras.url === '', { mode: s.mode, ...tras });
    await page.goto(U + '?abrir'); await page.waitForTimeout(4600);
    const sola = await page.evaluate(() => ({ home: !!document.querySelector('#homeView').offsetParent, busy: getComputedStyle(document.querySelector('#busy')).display !== 'none' }));
    check('?abrir sin archivo → vuelve la portada', sola.home && !sola.busy, sola);
    check('sin errores de JavaScript', errs.length === 0, errs);
    await ctx.close();
  }

  /* ===== móvil y iPad ===== */
  for (const dev of ['Pixel 7', 'iPad Pro 11']) {
    console.log('== ' + dev);
    const ctx = await b.newContext({ ...devices[dev] }); const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', e => errs.push(e.message)); await page.addInitScript(MOCK); await page.addInitScript(LQ);
    await page.goto(U); await page.waitForTimeout(400);
    await page.evaluate(`(async () => { const f = (${fileJs})(${JSON.stringify(b64)}, 'Plan de atención.pdf'); await window.__lq({ files: [{ getFile: async () => f }] }); })()`);
    await page.waitForTimeout(1500);
    const tag = dev === 'Pixel 7' ? 'movil' : 'ipad';
    let s = await st(page); check('abre en Ver', s.mode === 'mView' && s.page === '1', s);
    check('panel lateral cerrado al empezar', !(await page.evaluate(() => document.getElementById('viewView').classList.contains('drawer'))));
    const fits = await page.evaluate(() => { const r = document.querySelector('#vPages .vslot').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && document.documentElement.scrollWidth <= innerWidth; });
    check('la página cabe a lo ancho, sin desplazamiento lateral', fits);
    const dockLbl = await page.evaluate(() => [...document.querySelectorAll('#vDock .lb')].filter(l => getComputedStyle(l).display !== 'none').map(l => l.textContent));
    if (dev === 'Pixel 7') check('botonera compacta: solo «Editar» con texto', dockLbl.join() === 'Editar', dockLbl);
    const dockVis = await page.evaluate(() => [...document.querySelectorAll('#vDock [data-vt]')].filter(b => !b.hidden).map(b => b.dataset.vt).join());
    check('sin AutoFirma en móvil: la botonera lleva la firma a mano', dockVis === 'edit,sign,highlight,text,more', dockVis);
    check('sin AutoFirma en móvil: la barra de Editar no enseña «Firma digital»', await page.evaluate(() => document.querySelector('#dock .tool[data-tool="cert"]').hidden));
    await page.screenshot({ path: path.join(OUT, 'visor-' + tag + '.png') });
    await page.click('#vbar [data-panel="thumbs"]'); await page.waitForTimeout(400);
    check('miniaturas como cajón deslizante', await page.evaluate(() => document.getElementById('viewView').classList.contains('drawer')) && await page.isVisible('#vBack'));
    await page.screenshot({ path: path.join(OUT, 'visor-' + tag + '-panel.png') });
    await page.click('#vThumbs .sitem:nth-child(3)'); await page.waitForTimeout(400); s = await st(page);
    check('tocar la miniatura 3 → página 3 y se cierra el cajón', s.page === '3' && !(await page.isVisible('#vBack')), s.page);
    await page.click('[data-vt="edit"]'); await page.waitForTimeout(500); s = await st(page);
    check('«Editar» abre el editor', s.mode === 'mEdit', s.mode);
    await page.click('#mView'); await page.waitForTimeout(400); s = await st(page);
    check('volver a Ver mantiene la página 3', s.page === '3', s.page);
    check('sin errores de JavaScript', errs.length === 0, errs);
    await ctx.close();
  }

  await b.close();
  console.log(fails ? '\n' + fails + ' comprobaciones han fallado.' : '\nTodas las comprobaciones del visor han pasado.');
  process.exit(fails ? 1 : 0);
})();
