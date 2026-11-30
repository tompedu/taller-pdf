# Taller PDF

Editor de PDF en el navegador para la Fundación San Juan de Ávila: firmar, editar, unir, separar,
escanear, proteger, comprimir y compartir. **Los documentos se procesan en el dispositivo y nunca se suben
a ningún servidor.**

- **Aplicación en funcionamiento:** https://pdf.colegiosanjuandeavila.com/
- **Código:** https://github.com/tompedu/taller-pdf
- **Presentación (slides):** _PENDIENTE: enlace o `docs/presentacion.pptx`_
- **Vídeo explicativo:** _PENDIENTE: enlace público al vídeo_
- **Autor:** Tomás Periago
- Trabajo Final de Máster · Máster en Desarrollo con IA (BIG school)

> **Usuario de prueba:** no hace falta. La aplicación no tiene registro ni inicio de sesión.

## Descripción general

El profesorado y el personal de un colegio trabajan a diario con PDF que contienen datos de alumnado y
familias: actas, informes, matrículas, justificantes. Los editores de PDF en línea más conocidos funcionan
subiendo esos documentos a sus servidores.

Taller PDF hace todo el trabajo **en el navegador de quien lo usa**:

- El servidor solo entrega la página; nunca recibe los documentos.
- Sin backend, sin base de datos, sin cookies, sin analítica y sin recursos de otras empresas: librerías y
  tipografías se sirven desde el propio dominio, y una política CSP estricta lo garantiza.
- Se instala como aplicación (PWA) en Windows, Mac, Android, iPhone y iPad, funciona sin conexión y puede
  ser el visor de PDF predeterminado del ordenador.
- Firma con certificado digital (certificados instalados, DNIe o tarjeta) mediante AutoFirma, la aplicación
  gratuita del Gobierno de España. El resultado es una firma PAdES como la de las sedes electrónicas.

## Funcionalidades principales

| Grupo | Qué permite |
|---|---|
| Ver | Visor con zoom, doble página, miniaturas, índice, búsqueda de texto e impresión. Se abre al hacer doble clic en un PDF si la app es la predeterminada, y su botonera da acceso directo a la firma digital |
| Firmar | Firma a mano (dibujada, escrita o desde una foto) y firma con certificado digital mediante AutoFirma, con un sello que se puede colocar en cualquier página |
| Editar | Cambiar el texto del documento, escribir encima, rellenar formularios, resaltar, dibujar, añadir formas, marcas, fecha e imágenes |
| Privacidad | Censurar datos (tapar en negro y eliminar la información), proteger con contraseña (AES-256) y quitar la contraseña de un PDF si se conoce |
| Páginas | Unir varios PDF, separar, organizar, duplicar, girar, numerar páginas y añadir marca de agua |
| Tamaño y reparación | Comprimir y reparar PDF dañados |
| Entrada y salida | Escanear con la cámara del móvil (recorta y endereza solo), convertir fotos a PDF y exportar páginas a JPG |
| Compartir | Hoja de compartir del sistema en el móvil y hoja propia en el ordenador; en Android, recibir PDF compartidos desde otras apps |

## Stack tecnológico

- **HTML, CSS y JavaScript** sin framework. El código fuente está en `src/taller-pdf.html`; el build lo separa
  en `assets/app.css` y `assets/app.js` y copia librerías y fuentes.
- **[@cantoo/pdf-lib](https://github.com/cantoo-scribe/pdf-lib) 2.11.1**: creación y modificación de PDF, con cifrado AES-256 (MIT).
- **[pdf.js](https://mozilla.github.io/pdf.js/) 3.11.174**: dibujo de páginas y extracción de texto (Apache 2.0).
- **[SortableJS](https://sortablejs.github.io/Sortable/) 1.15.2**: reordenar páginas arrastrando (MIT).
- **Cliente @firma / autoscript.js 1.10.1**: comunicación con AutoFirma (GPL 2+ / EUPL 1.1).
- **Fuentes de [Fontsource](https://fontsource.org/)** (SIL OFL), alojadas en el propio servidor.
- **PWA**: Web App Manifest (accesos directos, `share_target`, `file_handlers`) y service worker.
- **Python 3** para el build y el servidor local; **Node.js** y **[Playwright](https://playwright.dev/) 1.65** para las pruebas.
- **GitHub Actions** para compilar, probar y publicar en IONOS por SFTP.
- **Apache** (`.htaccess`): HTTPS, caché y cabeceras de seguridad (CSP, entre otras).

## Instalación y ejecución

Requisitos: Node.js 20 o superior y Python 3.

```bash
git clone https://github.com/tompedu/taller-pdf.git
cd taller-pdf
npm install
npx playwright install chromium     # solo la primera vez, para las pruebas
npm run build                       # genera dist/taller-pdf
npm run serve                       # http://127.0.0.1:8765, con la misma CSP que producción
```

En Windows, si no existe `python3`: `python build/build_ionos.py` y `python build/serve.py dist/taller-pdf`.

`src/taller-pdf.html` también se puede abrir directamente en el navegador para una prueba rápida: en ese caso
carga las librerías desde CDN.

La firma con certificado solo funciona con la web servida por HTTPS y con AutoFirma instalada en el ordenador.

### Pruebas

```bash
npm test
```

Compila la aplicación, arranca el servidor local, pasa las seis baterías de pruebas y termina con error si
alguna comprobación falla (el puerto 8765 tiene que estar libre). Las pruebas usan Playwright y simulan
iPad (Safari), iPhone, Android y ordenador:

| Prueba | Qué comprueba |
|---|---|
| `tests/visor.js` | Modo Ver: abrir desde el sistema, navegar, zoom, índice, búsqueda, firma digital, imprimir y pasar a Editar |
| `tests/accesos-directos.js` | Accesos directos del icono: escanear, firmar, unir y editar |
| `tests/pwa-sin-conexion.js` | App instalable, uso sin conexión y recibir archivos compartidos en Android |
| `tests/imagenes-ipad-android.js` | Escáner, fotos a PDF, insertar imagen y firma desde una foto |
| `tests/hoja-compartir.js` | Hoja de compartir propia en claro y oscuro |
| `tests/compartir-escritorio.js` | Compartir en el ordenador y en Android |

Con el servidor en marcha (`npm run serve`) también se puede lanzar una sola: `npm run test:visor`,
`test:accesos`, `test:pwa`, `test:imagenes` o `test:compartir`. Las capturas quedan en `tests/out/`.

### Publicación

Al fusionar en `main`, la Action `.github/workflows/publicar-ionos.yml` compila, pasa todas las pruebas y
sube `dist/taller-pdf` a IONOS por SFTP; si alguna prueba falla, no se publica. En cada pull request solo
compila y pasa las pruebas. Los datos de acceso van en los *secrets* del repositorio. Detalles en
[docs/DESARROLLO.md](docs/DESARROLLO.md).

## Estructura del proyecto

```
taller-pdf/
├── src/taller-pdf.html       Código fuente: HTML, estilos y JavaScript
├── build/
│   ├── build_ionos.py        Genera dist/taller-pdf (separa CSS/JS, copia librerías y fuentes, versiona)
│   ├── serve.py              Servidor local con la misma CSP que producción
│   ├── sw.template.js        Service worker (caché y ruta /compartir de Android)
│   ├── htaccess.txt          .htaccess de producción
│   ├── LEEME.txt             Instrucciones de instalación en IONOS (se copia a dist)
│   ├── icons/                Iconos de la app, accesos directos y archivos PDF
│   └── *.js                  Generadores de iconos
├── afirma/autoscript.js      Cliente @firma oficial (AutoFirma)
├── tests/
│   ├── ejecutar.js           npm test: compila, arranca el servidor y pasa todas las pruebas
│   ├── comprobar.js          Utilidad común de las pruebas («ok» / «FALLO»)
│   ├── *.js                  Pruebas con Playwright
│   └── fixtures/             PDF y fotos de ejemplo
├── docs/
│   ├── DESARROLLO.md         Arquitectura, principios y publicación
│   └── visor/                Diseño del modo Ver y capturas
└── .github/workflows/        Pruebas y publicación automática en IONOS
```

## Proceso de desarrollo

_PENDIENTE: explicar con tus palabras cómo surgió la idea, qué herramientas de IA has usado y para qué, qué
decisiones técnicas tomaste y qué problemas tuviste que resolver (por ejemplo, las imágenes en iPhone y iPad,
la firma con AutoFirma o el visor como app predeterminada)._

## Privacidad

- Los PDF se procesan en el dispositivo; el servidor nunca los recibe.
- Sin cookies ni analítica. Las contraseñas que se ponen a los PDF no se guardan en ningún sitio.
- El proveedor de alojamiento guarda, como en cualquier web, registros técnicos de acceso (IP, fecha, página).

## Licencia

Taller PDF se distribuye bajo la licencia [GPL-3.0](LICENSE).

Licencias de terceros: @cantoo/pdf-lib (MIT), pdf.js (Apache 2.0), SortableJS (MIT), Cliente @firma /
autoscript.js (GPL 2+ / EUPL 1.1) y fuentes de Fontsource (SIL OFL). Se copian en `vendor/LICENCIAS` al construir.
