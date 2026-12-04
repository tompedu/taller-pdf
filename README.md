# Taller PDF

**Abre, edita y firma PDF desde el navegador. Gratis, sin cuenta y sin subir tus documentos a un servidor.**

[**Abrir Taller PDF**](https://pdf.colegiosanjuandeavila.com/)

## Por qué lo creé

En el colegio hay días en los que, antes de la primera clase, tengo un acta que firmar, un justificante que escanear y dos PDF que deberían ser uno. A veces estoy en el despacho. Otras, tengo a mano el móvil o el iPad. Quería resolver esas tareas en el momento, sin pagar una suscripción ni tener que ir a buscar el ordenador donde estaba instalado el programa.

También me preocupaba dónde acababan los archivos. En un colegio, un PDF puede contener datos de alumnado, de familias o de compañeros. Para juntar dos páginas o corregir un documento, subirlo a una web de terceros me parecía un paso que podíamos evitar.

De ahí salió Taller PDF. Lo empecé para el profesorado y el personal de la Fundación San Juan de Ávila. Quería abrir un enlace, hacer el trabajo y guardar el resultado. Y que al día siguiente pudiera hacer lo mismo desde otro dispositivo.

## Cómo se usa

1. Abre [Taller PDF](https://pdf.colegiosanjuandeavila.com/) en el ordenador, el móvil o la tableta.
2. Elige una herramienta y abre el archivo. En el ordenador también puedes arrastrar un PDF a la portada para entrar directamente en el visor.
3. Haz los cambios y descarga una copia. También puedes compartirla con las opciones disponibles en tu dispositivo.

Puedes usarlo directamente desde el navegador o instalarlo como aplicación web (PWA) si tu navegador ofrece esa opción. Tras la primera carga con conexión, el navegador guarda los archivos de la aplicación para que puedas volver a abrirla y trabajar sin internet.

En Windows, si la instalas con un navegador compatible, puedes elegir Taller PDF en **Abrir con** y establecerlo como visor predeterminado. En Android, con la aplicación instalada y un navegador compatible, puedes enviarle un archivo desde el menú **Compartir** de otra app.

## Qué puedes hacer

| Tarea | Qué permite Taller PDF |
| --- | --- |
| **Leer un PDF** | Ampliar, ajustar al ancho, ver dos páginas a la vez, navegar por miniaturas o por el índice, buscar texto e imprimir. Desde **Ver** puedes pasar a **Editar** en la misma página. |
| **Firmar** | Dibujar la firma, escribirla o colocarla desde una foto. En el ordenador también puedes firmar con certificado digital mediante AutoFirma. |
| **Editar y rellenar** | Corregir texto cuando el documento lo permite, escribir encima, rellenar formularios, resaltar, dibujar y añadir fechas, formas e imágenes. |
| **Censurar datos** | Cubrir las zonas elegidas y exportar esas páginas como imágenes. Así, el contenido cubierto desaparece de la copia y el texto restante de esas páginas deja de ser seleccionable. |
| **Organizar páginas** | Unir varios PDF, dividirlos, extraer páginas, reordenarlas, duplicarlas, eliminarlas, insertarlas o girarlas. También puedes numerarlas y añadir una marca de agua. |
| **Proteger o quitar una contraseña** | Guardar una copia cifrada con AES-256 o quitar la protección de un PDF cuya contraseña conoces. |
| **Comprimir o intentar reparar** | Reducir el peso de PDF con muchas fotos o escaneos e intentar recuperar documentos dañados cuando el archivo se puede leer. |
| **Escanear y convertir** | Escanear con la cámara del móvil, recortar y enderezar la imagen, convertir fotos a PDF o exportar páginas a JPG. |
| **Compartir** | Enviar la copia desde el menú de compartir del móvil o desde el panel de Taller PDF en el ordenador. |

### Firmar con certificado digital

Abre el PDF desde un ordenador con AutoFirma instalada y elige **Firma digital**. Puedes colocar un sello visible en la página que necesites o firmar sin sello. Al pulsar **Insertar y firmar**, AutoFirma te pedirá que selecciones el certificado y el PDF queda firmado en formato PAdES. Después puedes añadir más firmas, por ejemplo la de otra persona, y descargarlo cuando quieras. Si cambias el documento después de firmarlo, las firmas se quitan al descargarlo; con Deshacer se recuperan.

Desde el móvil y la tableta puedes añadir una firma manuscrita. Para usar el certificado, abre la versión publicada por HTTPS en un ordenador con AutoFirma. Taller PDF pide desactivar la protección por contraseña antes de firmar con certificado.

## Dónde están tus archivos

IONOS aloja la web y entrega su código, sus librerías y sus fuentes. **El navegador de tu dispositivo abre el PDF, aplica los cambios y genera la copia que descargas.** La aplicación carece de backend, base de datos, cuentas, cookies y analítica. Las contraseñas que introduces para abrir o proteger un PDF se usan durante la operación.

La versión publicada sirve sus recursos desde el mismo dominio. La conexión con AutoFirma se realiza en el propio ordenador. En Android, cuando recibes un archivo con **Compartir**, el navegador lo guarda temporalmente en el dispositivo y lo retira de esa caché después de entregarlo al editor.

El alojamiento puede conservar registros técnicos de acceso a la web, como la IP o la fecha. Si decides compartir una copia con una aplicación externa, esa aplicación gestiona el archivo desde ese momento.

## Cómo lo desarrollé

Empecé con un solo archivo HTML. Usé Claude para convertir cada tarea que necesitaba en una primera versión que pudiera probar en la vista previa. Cuando subí el proyecto a GitHub, seguí con Claude Code para trabajar sobre el repositorio. En esa etapa añadí el modo **Ver**, las pruebas con Playwright y la publicación automática.

Yo decidí qué problemas quería resolver, qué condiciones debía cumplir la aplicación y qué cambios valía la pena incorporar después de probarlos. Desde el principio quise que los documentos se procesaran en el dispositivo, que en producción las dependencias salieran del mismo dominio y que la interfaz se entendiera sin necesidad de un manual. También dejé la gestión de certificados en manos de AutoFirma, así que la web prescinde de la importación de archivos `.pfx` y `.p12`.

Hubo detalles que solo vi al usarla. En el iPad, varias fotos seguidas podían agotar la memoria de Safari. Ajusté la forma de leer las imágenes y de liberar los lienzos después de usarlos. En Android, el PDF compartido tenía que llegar incluso con la aplicación cerrada. En Windows, quería que al hacer doble clic en un PDF apareciera el documento directamente, así que el visor abre el archivo sin pasar por la portada.

La IA me ayudó a avanzar rápido con las primeras versiones. Probarlas en ordenador, iPad y Android me permitió decidir qué funcionaba de verdad en el día a día. Dejé por escrito las [decisiones técnicas](docs/DESARROLLO.md) y añadí pruebas de los recorridos que más costó ajustar.

## Ejecutarlo en local

Necesitas Git, Node.js 20 o superior y Python 3.

```bash
git clone https://github.com/tompedu/taller-pdf.git
cd taller-pdf
npm ci
npm run build
npm run serve
```

Abre  [http://127.0.0.1:8765/](http://127.0.0.1:8765/). La compilación genera la web estática en `dist/taller-pdf`. Si en Windows el comando disponible es `python`, puedes ejecutar `python build/build_ionos.py` y luego `python build/serve.py dist/taller-pdf`.

También puedes abrir `src/taller-pdf.html` directamente para una prueba rápida. Ese archivo fuente carga dependencias desde CDN. Para reproducir cómo se sirven en producción, usa la versión compilada.

### Código, pruebas y publicación

| Ruta | Contenido |
| --- | --- |
| [`src/taller-pdf.html`](src/taller-pdf.html) | Código fuente en HTML, CSS y JavaScript, sin framework. Usa PDF.js para mostrar páginas y extraer texto, @cantoo/pdf-lib para generar y modificar PDF, y SortableJS para ordenar páginas. |
| [`build/`](build/) | Compilación con Python, servidor local, configuración de Apache y archivos para instalar la web como PWA y usarla sin conexión. |
| [`afirma/autoscript.js`](afirma/autoscript.js) | Cliente de comunicación con AutoFirma. |
| [`tests/`](tests/) | Pruebas con Playwright del visor, los accesos directos, el trabajo sin conexión, las imágenes y la opción de compartir. |
| [`docs/DESARROLLO.md`](docs/DESARROLLO.md) y [`docs/visor/`](docs/visor/) | Arquitectura, guía de publicación y diseño del visor. |

Detén el servidor local si está abierto. Las pruebas necesitan el puerto 8765 libre.

```bash
npx playwright install chromium
npm test
```

El comando compila la aplicación, arranca el servidor y ejecuta seis suites de pruebas. Las capturas se guardan en `tests/out/`.

[GitHub Actions](.github/workflows/publicar-ionos.yml) comprueba la compilación y las pruebas en las solicitudes de cambio a `main`. Cuando llegan a `main` cambios en los archivos que vigila el flujo, la acción publica la web estática en IONOS por SFTP si todas las pruebas pasan. Las credenciales se configuran en los secretos del repositorio.

## Qué me queda por hacer

Quiero añadir una plantilla con el membrete de la Fundación, comprobar en VALIDe los PDF firmados con AutoFirma y dividir el código en módulos para que resulte más fácil de mantener.

Si encuentras un fallo, puedes contármelo en [Issues](https://github.com/tompedu/taller-pdf/issues). Me ayuda saber qué estabas intentando hacer, en qué navegador y desde qué dispositivo. Si hace falta adjuntar un archivo de ejemplo, usa uno que no contenga datos personales.

## Autoría y licencia

Soy **Tomás Periago**, maestro y director del Colegio San Juan de Ávila de La Caleta (Salobreña). Taller PDF nació de mi trabajo en el colegio y también es mi Trabajo Final del Máster en Desarrollo con IA de BIG school.

El código se distribuye bajo la [licencia GNU GPL v3 o posterior](LICENSE). Las licencias de las librerías y tipografías incluidas se copian en `vendor/LICENCIAS` al compilar.
