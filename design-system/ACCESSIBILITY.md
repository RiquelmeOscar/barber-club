# Accesibilidad

**Etapa 4. Fecha: 21/12/2026.** Objetivo: **WCAG 2.2, nivel AA**, en celular y PC, con tema claro y oscuro.

Marcas: **[H]** comprobado en el código o medido (`AUDIT.md`, `DESIGN_TOKENS.md`). **Pendiente** quiere decir que todavía no se probó.

## 1. Estado actual

| Tema | Hoy | Acción |
|---|---|---|
| Idioma de la página | `lang="es-AR"` [H] | Nada |
| Zoom | La etiqueta `viewport` no bloquea el zoom [H] | Nada. No agregar `maximum-scale` |
| Contraste de texto | Cumple AA en las pantallas revisadas, salvo el texto de ejemplo de los campos (P2) [H] | `--placeholder` (Etapa 6) |
| Contraste de controles | Bordes de campos entre 3,28 y 3,55. Barra roja en oscuro 3,23 [H] | Nada. La barra lleva además texto |
| Foco visible | Contorno de 3 px. En claro mide 3,25 contra el fondo [H] | `--focus` #2563eb (4,57) en claro y #9cc3ff en oscuro |
| Foco al cambiar de pantalla | Al abrir una ficha en el celular, el foco queda en `body` (P3) [H] | Etapa 6, sección 4 |
| Encabezados | Los estados vacíos y los mensajes de página no tienen encabezado (P4) [H] | Etapa 6, sección 5 |
| Tamaño de los controles | 44 px o más en todas las pantallas revisadas [H] | Nada |
| Etiquetas de formulario | Todos los campos tienen etiqueta visible con `Field` [H] | Nada |
| Avisos | El aviso flotante usa `role="status"` y los errores `role="alert"` [H] | Nada |
| Ventanas | `<dialog>` nativo: atrapa el foco, cierra con Escape y devuelve el foco [H] | Nada |
| Movimiento | El aviso flotante respeta `prefers-reduced-motion` [H] | Mantener en toda animación nueva |
| Enlace para saltar al contenido | No existe [H]. El criterio 2.4.1 se cubre con `<main>` y los encabezados | `SCREEN_SPECIFICATIONS.md`, decisión 3 |
| Lectores de pantalla | **Pendiente** | Sección 7 |

## 2. Contraste

- **Texto:** 4,5:1 o más. Texto grande (24 px, o 18,66 px en negrita): 3:1 o más.
- **Controles y gráficos que informan:** bordes de campos y botones secundarios, contorno de foco, barra de avance. Piden 3:1 o más contra lo que tienen al lado.
- **Cada par de colores nuevo se mide** antes de usarse, en claro y en oscuro. La tabla vigente está en `DESIGN_TOKENS.md`, sección 2.
- **El color del dueño (`--shop`) no garantiza contraste.** Por eso nunca lleva texto ni botones, y lo que muestra (la barra de avance) también se dice en texto.

## 3. Nunca solo con color

- "Disponible" y "Faltan 40" son etiquetas con texto, no puntos verdes o grises.
- Los movimientos llevan signo (+10, −50) además del color.
- La sección actual de la navegación lleva `aria-current` y una línea, además del cambio de color.
- Los errores se escriben. El borde rojo es un refuerzo, no el mensaje.

## 4. Foco y teclado

- **Todo se usa con teclado.** Orden lógico, sin trampas, y Escape cierra las hojas.
- **Foco siempre visible**, con `:focus-visible` y el token `--focus`. Dentro del encabezado nocturno se usa `--on-night-focus`. Los títulos que reciben el foco al llegar a una pantalla no muestran el anillo: nadie puede accionarlos.
- **Las barras fijas no tapan el elemento enfocado** (WCAG 2.2, criterio 2.4.11).
  - **Hoy:** solo las pantallas con `.actionbar` tienen `scroll-padding-bottom`.
  - **Pendiente:** las pantallas que solo tienen la navegación inferior de 60 px no reservan ese espacio. Medido en la Etapa 7: nada queda tapado del todo, pero en Actividad 2 de 12 elementos quedan tapados en parte (`FINAL_AUDIT.md`, H3).
- **Al cambiar de pantalla, el foco va al encabezado nuevo.**
  - **Hoy (P3):** al abrir la ficha de un cliente en el celular, el foco queda en `body`. Quien usa lector de pantalla o teclado no sabe que cambió la pantalla.
  - **Etapa 6:** el `<h2>` con el nombre del cliente recibe el foco (`tabIndex={-1}` y `focus()`) cuando se abre la ficha. Lo mismo al pasar de una sección a otra del panel.

## 5. Estructura y nombres

- **Un `<h1>` por página:** el nombre de la barbería, en `Hero` o en `TopBar`. Debajo, `<h2>` por bloque y `<h3>` por grupo, sin saltar niveles.
  - **Hoy (P4):** `Empty` usa `<b>` como título, y `Message`, que ocupa toda la página, tampoco tiene encabezado.
  - **Etapa 6:** `Empty` recibe el nivel de encabezado según dónde esté. `Message` usa `<h1>`.
- **Regiones:** `header`, `main` y `nav` con `aria-label` ("Secciones del panel"). La búsqueda de la Caja tiene `role="search"`.
- **Botones con objeto:** cuando varios botones dicen lo mismo, la etiqueta accesible agrega el objeto. Ya lo hacen `ConfirmButton` (`label`) y los botones **Quitar**.
- **Íconos:** decorativos con `aria-hidden`, siempre acompañados de texto. No hay botones que sean solo un ícono, y no deben agregarse.
- **Barra de avance:** `role="progressbar"` con `aria-valuenow`, `aria-valuemin` y `aria-valuemax`, más el texto que la explica.

## 6. Formularios

- Etiqueta visible unida al campo (`Field` genera `id` y `htmlFor`). La ayuda va unida con `aria-describedby`.
- Los errores de formulario usan `role="alert"` y dicen qué corregir.
- **Pendiente:** unir el error al campo con `aria-describedby` y `aria-invalid` cuando el error es de un campo concreto. Hoy el mensaje aparece debajo del formulario y se anuncia, pero no queda unido al campo (`FINAL_AUDIT.md`, H2).
- Autocompletar donde corresponde: `autoComplete="tel"` en el teléfono del cliente. En los campos donde no sirve, como la búsqueda de la Caja o los motivos, va `autoComplete="off"`.
- **Resultados de búsqueda:** la cantidad se anuncia con un `role="status"` oculto (`.sr-only`). Al corregir P1, ese elemento tiene que seguir siendo legible para los lectores de pantalla.

## 7. Movimiento

- Toda animación se apaga con `prefers-reduced-motion: reduce` (`ANIMATION_GUIDELINES.md`).
- Nada parpadea más de tres veces por segundo.
- Nada se mueve solo durante más de 5 segundos. No hay carruseles ni textos que se desplacen solos.

## 8. Pruebas

| Prueba | Herramienta | Estado |
|---|---|---|
| Desborde, tamaño de controles, letra de campos y etiquetas | `scripts/revisar-movil.js` de `barber-club-ux-movil`, a 390 × 844 y 360 × 640 | Hecha en la Etapa 1: 26 combinaciones [H] |
| Contraste de los tokens | Cálculo WCAG 2 sobre los colores reales | Hecho en las Etapas 3 y 4 [H] |
| Recorrido completo solo con teclado | Navegador de escritorio a 1280 × 800 | **Hecho** en la Etapa 7 (`FINAL_AUDIT.md`) |
| Lector de pantalla en el celular | TalkBack (Android) y VoiceOver (iPhone), en un equipo real | **Pendiente** |
| Revisión automática | axe o Lighthouse | **Pendiente.** Requiere instalar una herramienta o usar una extensión del navegador: se pide aprobación antes |
| Zoom al 200 % y texto agrandado del sistema | Navegador y celular | Zoom: **hecho** en la Etapa 7, sin desplazamiento horizontal. Texto agrandado en el celular: **pendiente** |

**Para cada cambio de pantalla de la Etapa 6:**

- [x] `revisar-movil.js` da `ok: true` en los dos tamaños.
- [x] Tema claro y oscuro: nada por debajo de lo pedido en la sección 2.
- [x] El foco llega al encabezado de la pantalla nueva y se ve.
- [x] Todo se puede hacer con teclado, y Escape cierra lo que se abrió.
- [x] Con la animación desactivada, no se pierde información.
- [x] Nombres de 40 letras sin desbordes.
