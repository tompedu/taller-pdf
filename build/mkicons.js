const { chromium } = require('playwright'); const path = require('path');
const G = '<g fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M18.5 7H11a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V11.5z"/><path d="M18.5 7v4.5H23"/></g><path d="M13 20.5l4.5-4.5 2 2-4.5 4.5H13z" fill="none" stroke="#78A6FF" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>';
// scale s: glyph size relative to full-bleed (1 = como el favicon)
const svg = (rounded, s) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1D2740"/><stop offset="1" stop-color="#141B2D"/></linearGradient></defs><rect width="32" height="32" rx="${rounded ? 7 : 0}" fill="#141B2D"/><g transform="translate(16 16) scale(${s}) translate(-16 -16)">${G}</g></svg>`;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const out = [['icon-192.png', 192, true, 1.0], ['icon-512.png', 512, true, 1.0], ['maskable-512.png', 512, false, 0.85], ['apple-touch-icon.png', 180, false, 1.2]];
  for (const [n, px, r, s] of out) {
    await p.setViewportSize({ width: px, height: px });
    await p.setContent(`<html><body style="margin:0;background:transparent">${svg(r, s).replace('<svg ', `<svg width="${px}" height="${px}" `)}</body></html>`);
    await p.screenshot({ path: path.join(__dirname, 'icons', n), omitBackground: r });
  }
  await b.close();
})();
