// Icono de los archivos .pdf cuando Taller PDF es la app predeterminada (manifest › file_handlers › icons).
// Hoja blanca con esquina doblada, banda «PDF» con el color de la app y el lápiz azul del icono.
const { chromium } = require('playwright'); const path = require('path');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <path d="M14 3h25l15 15v40a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z" fill="#fff" stroke="#9AA4B8" stroke-width="2" stroke-linejoin="round"/>
  <path d="M39 3v12a3 3 0 0 0 3 3h12" fill="#E6EAF2" stroke="#9AA4B8" stroke-width="2" stroke-linejoin="round"/>
  <rect x="4" y="34" width="40" height="18" rx="3" fill="#141B2D"/>
  <text x="24" y="47.5" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-weight="800" font-size="13" fill="#fff" letter-spacing=".5">PDF</text>
  <path d="M46 46l9-9 4 4-9 9h-4z" fill="#78A6FF" stroke="#2F6FED" stroke-width="1.5" stroke-linejoin="round"/>
</svg>`;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  for (const px of [32, 48, 256]) {
    await p.setViewportSize({ width: px, height: px });
    await p.setContent(`<html><body style="margin:0;background:transparent">${svg.replace('<svg ', `<svg width="${px}" height="${px}" `)}</body></html>`);
    await p.screenshot({ path: path.join(__dirname, 'icons', `archivo-pdf-${px}.png`), omitBackground: true });
  }
  await b.close(); console.log('ok');
})();
