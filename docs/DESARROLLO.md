# Taller PDF — guía de desarrollo

Aplicación web en español para editar PDF de la Fundación San Juan de Ávila (colegio).
Publicada en https://pdf.colegiosanjuandeavila.com/ (IONOS, alojamiento compartido, carpeta `/pdf` del espacio web;
el usuario SFTP de la app entra directamente en ella, así que por SFTP es `/`).
Responsable: Tomás (dirección). Usuarios: profesorado y personal, en ordenador, móvil y iPad.

## Principios del proyecto

- **Los documentos nunca salen del dispositivo.** Todo se procesa en el navegador. Sin backend, sin base de
  datos, sin PHP, sin analítica, sin cookies. No añadir peticiones de red con contenido de documentos.
- **Sin dominios externos en la versión de IONOS**: librerías y fuentes van en `vendor/` y `fonts/` (las copia
  el build). La CSP de `build/htaccess.txt` solo permite el propio dominio y AutoFirma en `127.0.0.1`.
- Textos de la interfaz en **español de España**, tono claro y cercano (tuteo), sin tecnicismos.
- Firma con certificado **solo con AutoFirma** (ordenador). Sin opción .pfx/.p12 (se quitó a propósito).
  En móviles la firma con certificado está desactivada con un aviso; no inicializar AutoScript en móvil.
- Iconos de terceros (Gmail, WhatsApp…): **no reproducir logotipos oficiales**, solo iconos genéricos.

## Estructura

```
src/taller-pdf.html    Código fuente único: HTML + <style> + <script> (CDN en la versión de prueba)
build/build_ionos.py   Genera dist/taller-pdf: separa CSS/JS, copia vendor y fuentes, manifest, sw.js, ?v=
build/sw.template.js   Service worker (caché de la app, ruta /compartir para Android)
build/htaccess.txt     .htaccess de producción (HTTPS, CSP, caché)
build/icons/           Iconos de la app y de los accesos directos (los generan mkicons.js / scicons.js)
afirma/autoscript.js   Cliente @firma 1.10.1 (oficial, GPL/EUPL)
tests/                 Pruebas con Playwright (necesitan el servidor local en 127.0.0.1:8765)
docs/visor/            Diseño del modo Ver y capturas del resultado
```

`src/taller-pdf.html` también se puede abrir tal cual en un navegador para probar: usa las librerías por CDN.

## Construir y probar

```bash
npm install
npx playwright install chromium     # solo la primera vez
npm run build                       # → dist/taller-pdf
npm run serve                       # http://127.0.0.1:8765 (con la misma CSP que IONOS)
npm test                            # compila, arranca el servidor y pasa todas las pruebas
```

En Windows no hay `python3`: usa `python build/build_ionos.py` y `python build/serve.py dist/taller-pdf`.
El servidor bloquea la carpeta `dist`, así que hay que pararlo antes de volver a compilar.
`npm test` (`tests/ejecutar.js`) necesita el puerto 8765 libre: para antes `npm run serve`. Cada prueba imprime
«ok» o «FALLO» por comprobación (`tests/comprobar.js`) y termina con error si alguna falla. También se puede
lanzar una sola con el servidor en marcha: `npm run test:visor`, `test:imagenes`, `test:pwa`, `test:accesos`
o `test:compartir`.

Las pruebas simulan iPad (Safari), Android y escritorio; la hoja de compartir del sistema se simula con
`navigator.share` falso. Las capturas quedan en `tests/out/`.

## Arquitectura (resumen)

- Estado en memoria en `state`: `sources` (bytes de cada PDF), `pages` (orden, giro, elementos `items`),
  historial de deshacer. Nada se guarda en el servidor.
- pdf.js pinta páginas y extrae texto; pdf-lib (@cantoo, con cifrado AES-256) genera el PDF final.
- Flujo de salida: `exportList` → `buildPdf` → `offerFile` (descargar) o `shareFiles` (compartir).
- Modos: portada (tareas), `Ver`, `Organizar` y `Editar` (`setMode('view'|'org'|'edit')`). Cambiar de modo
  conserva la página actual (`state.current`).
- Modo Ver (`renderView`): lector con zoom propio (`state.vzoom`/`vfit`), giro solo de pantalla (`vrot`), doble
  página, panel lateral (miniaturas, índice con `getOutline`, buscar con `getTextContent`) y botonera que entra
  en Editar con una herramienta. En la botonera, el ordenador lleva «Firma digital» (`openCert`, AutoFirma) y la
  firma a mano pasa al menú «…»; en móvil y tableta (`IS_MOBILE_OS`) va la firma a mano. Reutiliza `wantPage`/`pumpPages`/`renderPage` (las páginas de Ver llevan
  `el._view`). Se abre en Ver cuando el PDF llega del sistema: `handleFiles(files, at, { view: true })` desde
  `launchQueue`, `?compartido` y al soltarlo en la portada. Imprimir (`printDoc`) pinta las páginas en `#printArea`.
- PWA: `manifest.webmanifest` (accesos directos, share_target, file_handlers) + `sw.js`; `launchQueue`
  abre los PDF cuando la app es la predeterminada en Windows/Mac.
- iPhone/iPad: imágenes con `decodeImage` (no usar `createImageBitmap` con opciones), lienzos pequeños y
  liberados con `freeCanvas`, sin `ctx.filter`.
- Compartir: en móvil, hoja del sistema (`navigator.share`); en ordenador, hoja propia con iconos +
  «Más aplicaciones» (panel de Windows/Mac). Exige toque reciente: si caduca, se pide con un botón.


## Publicar en IONOS

**Automático:** la Action `.github/workflows/publicar-ionos.yml` se ejecuta al fusionar en `main` (si cambian
`src/`, `build/`, `afirma/` o `package*.json`) y también a mano desde GitHub › Actions › «Publicar en IONOS» ›
*Run workflow*. Compila, pasa todas las pruebas (`npm test`) y sube `dist/taller-pdf` por SFTP: primero todo lo
demás y al final `sw.js` e `index.html`. No borra nada del servidor. En cada pull request hacia `main` solo
compila y pasa las pruebas, sin publicar.

Configuración en GitHub › Settings › Secrets and variables › Actions (los datos de acceso nunca van en el
repositorio):

| Tipo | Nombre | Valor |
|---|---|---|
| Secret | `IONOS_SFTP_HOST` | Servidor SFTP (IONOS › Hosting › SFTP & SSH), p. ej. `access-123456.webspace-host.com` |
| Secret | `IONOS_SFTP_USER` | Usuario SFTP |
| Secret | `IONOS_SFTP_PASSWORD` | Contraseña SFTP |
| Secret (recomendado) | `IONOS_SFTP_KNOWN_HOSTS` | Salida de `ssh-keyscan <servidor>` comprobada con la huella que muestra IONOS |
| Variable (opcional) | `IONOS_SFTP_DIR` | Carpeta de la app vista por SFTP; por defecto `/` (el usuario SFTP ya entra en `/pdf`) |
| Variable (opcional) | `IONOS_SFTP_PORT` | Puerto; por defecto `22` |

Sin `IONOS_SFTP_KNOWN_HOSTS` la Action acepta la huella que dé el servidor en ese momento y avisa.

**A mano** (si la Action no está configurada): tras `npm run build`, subir a la raíz del sitio «PDF» (carpeta `/pdf` del espacio web) los archivos que cambien,
normalmente `index.html`, `sw.js`, `assets/app.js`, `assets/app.css` (y `manifest.webmanifest`, `.htaccess`
o `icons/` si cambian). El build pone `?v=fecha` a CSS/JS y cambia la versión del service worker, así que los
usuarios reciben la versión nueva al recargar.

## Visor de PDF (modo Ver)

Especificación en `docs/visor/README.md`; capturas del resultado en `docs/visor/capturas/`.

## Mejoras previstas

- Hoja tipo con el membrete de la fundación.
- Validar en VALIDe las firmas hechas con AutoFirma.
- Dividir `src/taller-pdf.html` en archivos por función (estilos y JavaScript por módulos).
