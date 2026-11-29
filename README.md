# Taller PDF

Editor de PDF en el navegador para la Fundación San Juan de Ávila: firmar, editar, unir, separar,
escanear, proteger, comprimir y compartir. Los documentos se procesan en el dispositivo y nunca se suben a
ningún servidor.

- Producción: https://pdf.colegiosanjuandeavila.com/ (IONOS)
- Se instala como app en Windows, Mac, Android, iPhone y iPad.

## Desarrollo

```bash
npm install
npx playwright install chromium
npm run build      # genera dist/taller-pdf
npm run serve      # http://127.0.0.1:8765
```

Detalles de arquitectura, reglas y publicación: [docs/DESARROLLO.md](docs/DESARROLLO.md).

## Licencias de terceros

pdf-lib (MIT), pdf.js (Apache 2.0), SortableJS (MIT), Cliente @firma / autoscript.js (GPL 2+ / EUPL 1.1),
fuentes de Fontsource (SIL OFL). Las licencias se copian en `vendor/LICENCIAS` al construir.
