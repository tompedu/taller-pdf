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

### De dónde sale la idea

En el colegio firmamos, unimos y corregimos PDF a diario: actas, informes, matrículas, justificantes. Lo
habitual era usar editores en línea que suben esos documentos, con datos de alumnado y familias, a
servidores de otras empresas. Quería una herramienta que hiciera lo mismo sin que el documento saliera
nunca del ordenador, del móvil o del iPad de quien la usa, y que el profesorado pudiera usar sin
instalar nada ni crear una cuenta.

### Cómo lo he desarrollado

He desarrollado Taller PDF con **Claude**, el asistente de IA de Anthropic, como herramienta principal de
programación:

- **Primera versión** [confirma: fechas aproximadas]: la construí con Claude en claude.ai, pidiendo cada
  función, probándola en la vista previa y corrigiendo lo que no funcionaba. Por eso el código empezó como
  un único archivo HTML.
- **Segunda fase**, con el proyecto ya en GitHub: trabajé con **Claude Code** sobre el repositorio para
  añadir el modo Ver, la publicación automática en IONOS, las pruebas con Playwright y la preparación de
  esta entrega.

Mi forma de trabajar ha sido la de quien dirige el proyecto: escribir qué quería y con qué reglas, revisar
las capturas y los cambios propuestos, probar cada versión en dispositivos reales (ordenador, iPad,
Android) y decidir qué se quedaba y qué no. Las reglas fijas del proyecto (que nada salga del
dispositivo, sin dominios externos, textos en español cercano) las escribí al principio y se aplican a
todo el código; están en [docs/DESARROLLO.md](docs/DESARROLLO.md).

### Decisiones que he tomado y por qué

- **Sin servidor ni base de datos.** Es la única forma de garantizar que los documentos no salen del
  dispositivo, y además el alojamiento compartido del colegio (IONOS) basta para publicarla.
- **Sin framework.** HTML, CSS y JavaScript con tres librerías conocidas: menos dependencias que mantener
  y una web que carga rápido y funciona sin conexión.
- **Firma con certificado solo con AutoFirma.** Hubo una versión que permitía subir el certificado
  (.pfx/.p12) a la web y la quité a propósito [confirma el motivo: por ejemplo, que nadie escriba la contraseña de su
  certificado en una página]. AutoFirma es la aplicación oficial y produce la misma firma que las sedes electrónicas.
- **Sin logotipos de otras empresas** en la hoja de compartir: solo iconos genéricos.
- **El modo Ver.** Para que sirva como visor predeterminado de PDF en Windows, comparé tres diseños
  (`docs/visor/`) y elegí la opción C con la botonera de la B. Después ajusté el comportamiento usándola:
  abrir un archivo va directo a Ver sin pasar por la portada, y la firma digital está en la botonera
  porque en el colegio se usa más que la firma a mano.
- **Publicación automática.** Al fusionar en `main`, GitHub Actions compila, pasa todas las pruebas y sube
  la web a IONOS; si una prueba falla, no se publica.

### Problemas que hubo que resolver

- **Fotos en iPhone y iPad:** Safari fallaba con algunas funciones del navegador para tratar imágenes y
  se quedaba sin memoria con lienzos grandes. Se resolvió con una forma propia de decodificar las fotos y
  liberando cada lienzo al terminar.
- **Compartir en Android:** que Taller PDF aparezca en el menú «Compartir» de otras apps y reciba el
  archivo aunque la app esté cerrada (service worker con `share_target`).
- **Visor predeterminado en Windows:** al abrir un PDF se veía un momento la portada antes del documento.
  Ahora la app sabe desde el primer instante que llega un archivo y va directa a Ver.
- **Publicación en IONOS:** la primera publicación automática subió los archivos a una carpeta
  equivocada, porque el usuario SFTP ya entra dentro de la carpeta de la web. Se detectó comparando la
  versión publicada con la del repositorio.
- **El sello de la firma digital** no se podía arrastrar a otra página: lo encontré probando con
  AutoFirma real y se corrigió para todos los elementos.
- **Lo que no se pudo resolver:** el icono de los archivos PDF en el Explorador de Windows. Chrome
  registra el tipo de archivo sin icono y no depende de la web.

### Qué he aprendido

[Escribe aquí con tus palabras: qué te ha aportado trabajar así, qué te ha costado, en qué ha acertado
la IA y en qué has tenido que corregirla. Por ejemplo: que el código generado hay que probarlo en
dispositivos reales, y que por eso las pruebas comprueban resultados y bloquean la publicación si algo
falla.]

### Qué haría a continuación

- Dividir el código fuente en archivos por función (estilos y JavaScript por módulos).
- Añadir la hoja tipo con el membrete de la fundación.
- Validar en VALIDe las firmas hechas con AutoFirma.

## Privacidad

- Los PDF se procesan en el dispositivo; el servidor nunca los recibe.
- Sin cookies ni analítica. Las contraseñas que se ponen a los PDF no se guardan en ningún sitio.
- El proveedor de alojamiento guarda, como en cualquier web, registros técnicos de acceso (IP, fecha, página).

## Licencia

Taller PDF se distribuye bajo la licencia [GPL-3.0](LICENSE).

Licencias de terceros: @cantoo/pdf-lib (MIT), pdf.js (Apache 2.0), SortableJS (MIT), Cliente @firma /
autoscript.js (GPL 2+ / EUPL 1.1) y fuentes de Fontsource (SIL OFL). Se copian en `vendor/LICENCIAS` al construir.
