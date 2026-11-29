// Iconos de los accesos directos (se dibujan con canvas; el mismo código sirve para subirlos a IONOS)
const SC = [
  ['sc-escanear.png', '#C11574', ['M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3', 'M4 12h16']],
  ['sc-firmar.png', '#7C3AED', ['M3 19c2.5 0 4-6 6-6s0 6 2.5 6 3-4 4.5-4 1 2 2 2h3', 'M15 3l4 4-7 7H8v-4z']],
  ['sc-unir.png', '#E8710A', ['M8 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h3M16 4h3a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-3M9 12h6M12 9l3 3-3 3']],
  ['sc-editar.png', '#2F6FED', ['M4 20h4L19 9l-4-4L4 16z', 'M13.5 6.5l4 4']],
];
const DRAW = `async (px, bg, paths) => {
  const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, px, px); g.scale(px / 24, px / 24);
  g.translate(12, 12); g.scale(0.58, 0.58); g.translate(-12, -12);
  g.strokeStyle = '#fff'; g.lineWidth = 2; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const d of paths) g.stroke(new Path2D(d));
  const b = await new Promise(r => c.toBlob(r, 'image/png')); return [...new Uint8Array(await b.arrayBuffer())];
}`;
module.exports = { SC, DRAW };
if (require.main === module) (async () => {
  const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
  const b = await chromium.launch(); const p = await b.newPage();
  for (const [n, bg, paths] of SC) {
    const bytes = await p.evaluate(([src, bg, paths]) => eval(src)(192, bg, paths), [DRAW, bg, paths]);
    fs.writeFileSync(path.join(__dirname, 'icons', n), Buffer.from(bytes));
  }
  await b.close(); console.log('ok');
})();
