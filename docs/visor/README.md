# Visor de PDF — especificación

Objetivo: que Taller PDF sirva como **visor predeterminado de PDF** en Windows (app instalada) y que desde el
visor se pase a editar con un clic.

Decisión: **opción C** (nuevo modo «Ver» junto a Organizar y Editar) **con la botonera inferior de la
opción B** (acciones rápidas). Imágenes: `opcion-C-modo-ver.png` (base) y `opcion-B-lector-limpio.png`
(botonera). La opción A (`opcion-A-panel-herramientas.png`) queda descartada.

## Comportamiento

- Pestañas en la barra superior: **Ver | Organizar | Editar** (amplía el `.seg` actual de `setMode`).
- Se abre en **Ver** cuando el PDF llega desde el sistema: `launchQueue` (doble clic / Abrir con),
  `?compartido` (Android) y arrastrar un PDF a la portada. Desde las tarjetas de tareas se mantiene el
  comportamiento actual (abren la herramienta elegida).
- Cambiar de modo conserva la página actual.

## Modo Ver

- Barra de lectura bajo la superior: miniaturas, índice, buscar · anterior/siguiente, campo de página
  «3 / 13» · zoom − 110 % + · ajustar al ancho / a la página · girar vista · lectura a doble página ·
  pantalla completa.
- Panel lateral plegable con tres pestañas:
  - **Miniaturas** (reutilizar `renderThumb`/`pumpThumbs`), página actual resaltada.
  - **Índice**: marcadores del PDF con `pdfDoc.getOutline()`; si no hay, ocultar la pestaña.
  - **Buscar**: texto con `getTextContent`, lista de resultados con contexto y resaltado en la página.
- Botonera flotante inferior: **Editar** (principal), **Firmar**, **Resaltar**, **Texto**, **…** (abre el
  resto de herramientas). Cada botón entra en Editar con esa herramienta activa.
- Desplazamiento continuo con renderizado perezoso de las páginas visibles (`wantPage`/`pumpPages`).
- Atajos: ←/→ y AvPág/RePág (página), Inicio/Fin, Ctrl+F (buscar), Ctrl + / Ctrl − / Ctrl 0 (zoom),
  F11 o botón (pantalla completa), E (editar).
- Imprimir: botón en la barra superior.
- Móvil/iPad: panel lateral como cajón deslizante; botonera inferior compacta (solo iconos + Editar).

## Criterios de aceptación

- Abrir un PDF desde Windows («Abrir con › Taller PDF») muestra el modo Ver en la página 1, sin pasos extra.
- Desde Ver, «Editar» abre el editor en la misma página; volver a Ver mantiene la página.
- Funciona sin conexión (PWA) y no hace peticiones de red con el documento.
- Pruebas de Playwright nuevas para: abrir en Ver, navegación, buscar, índice y paso a Editar.
