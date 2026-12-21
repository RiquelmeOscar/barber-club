# Auditoría final (Etapa 7)

Repite las mediciones de `AUDIT.md` sobre el resultado de la Etapa 6 y corre las pruebas que `ACCESSIBILITY.md` dejó pendientes.

**Comparación:** el código previo a la Etapa 6 (commit `9eadfb4`) contra el actual (`c950828`). Las mediciones se hicieron el 21/12, sobre la demo con los datos de ejemplo, en un navegador de escritorio (Chromium, Playwright). Nada se probó en un celular real.

Marcas: **[H]** medido o comprobado. **Pendiente**: todavía no se probó.

## 1. Resumen

- **Los cinco problemas de la auditoría están resueltos o cerrados.** P1 a P4 quedaron arreglados y con una prueba que los vigila. P5 se midió y se aceptó.
- **El cambio principal está hecho:** quien vuelve a la página del cliente ve sus puntos sin tocar nada, dentro de la primera pantalla a 360 × 640.
- **El CSS es coherente:** todos los colores, tamaños, espacios, radios y duraciones salen de tokens. Una prueba falla si vuelve a aparecer un valor suelto.
- **Hallazgos nuevos:** tres, menores. Están en la sección 5.
- **Sin hacer:** las pruebas en un celular real y con lectores de pantalla, la revisión automática (axe) y las oportunidades O3 y O5 a O9.

## 2. Problemas de `AUDIT.md`

| # | Problema | Estado | Cómo se comprueba |
|---|---|---|---|
| P1 | Caja en PC con dos barras de desplazamiento (1111 px en vez de 832) | **Resuelto** [H] | `e2e/a11y-fixes.spec.ts`: con 15 clientes, la página no supera el alto de la ventana |
| P2 | Texto de ejemplo por debajo de AA (4,3 claro, 3,8 oscuro) | **Resuelto** [H] | Token `--placeholder`. `tests/tokens.test.ts` y `e2e/a11y.spec.ts` |
| P3 | Foco perdido al cambiar de pantalla | **Resuelto** [H] | `arrivalFocus`. `e2e/a11y-fixes.spec.ts` y la prueba de teclado (sección 4) |
| P4 | Mensajes de página completa sin encabezado | **Resuelto** [H] | `Message` usa `h1` y `Empty` un encabezado. `e2e/a11y-fixes.spec.ts` |
| P5 | 163 kB comprimidos de JavaScript en la página del cliente | **Cerrado** [H] | Separarla ahorraría menos del 1 %. Pasó de 162,92 a 163,01 kB, y aprobaste la diferencia (`IMPLEMENTATION_PLAN.md`, paso 8) |

## 3. Coherencia del CSS [H]

Medido en `app.css`, con el mismo criterio que en `AUDIT.md`.

| Medición | Antes | Ahora | Nota |
|---|---|---|---|
| Tamaños de letra distintos | 16 | 9 | Todos son tokens (`--text-*`, `--title-*`, `--number-*`) |
| Radios distintos | 7 | 6 | Todos son tokens (`--radius-*`) |
| Separaciones (`gap`) distintas | 10 | 7 | Todas en pasos de 4 (`--space-*`) |
| Colores hexadecimales en `app.css` | 16 | 0 | |
| Atributos `style` en los componentes | 19 | 4 | Quedan solo los que vienen de los datos: el color de la barbería y el ancho de la barra |
| Transiciones y animaciones | 1 | 7 | Todas con duraciones en tokens. Con movimiento reducido valen 0 |
| Estados `:hover` y `:active` | 0 | Sí | `:hover` solo con puntero fino |

En `AUDIT.md` figuraban 15 tamaños de letra y 8 colores. La diferencia es de criterio: allí se contaron distintos y fuera de `tokens.css`; acá se contaron todas las apariciones en `app.css`, antes y después.

## 4. Pruebas

### Automáticas [H]

| Suite | Resultado |
|---|---|
| `pnpm typecheck` y `pnpm lint` | Sin errores |
| `pnpm test` (unitarias, contraste, tokens, estilos en línea) | 145 pasan |
| `pnpm e2e` (Playwright, celular 390 × 844 y PC 1280 × 800) | 40 pasan, 2 omitidas a propósito (la prueba de P1 solo corre en PC) |
| `revisar-movil.js` a 390 × 844 y 360 × 640, 11 pantallas, nombres de 40 letras | `ok: true` (`e2e/mobile-check.spec.ts`) |

### Pendientes de `ACCESSIBILITY.md`

| Prueba | Estado | Resultado |
|---|---|---|
| Recorrido completo con teclado, 1280 × 800 | **Hecho** [H] | Ver abajo |
| Zoom al 200 % y reflujo (640 × 400 y 320 × 256) | **Hecho** [H] | Sin desplazamiento horizontal en cliente, Caja, ficha, Actividad ni Mi local. Ver el hallazgo H1 |
| Foco tapado por barras fijas (WCAG 2.4.11), 390 × 844 | **Hecho** [H] | Ningún elemento enfocado queda tapado del todo. Ver el hallazgo H3 |
| Errores unidos al campo | **Hecho** [H] | Ver el hallazgo H2 |
| Lector de pantalla (TalkBack y VoiceOver) | **Pendiente** | Necesita un celular real |
| Revisión automática (axe o Lighthouse) | **Pendiente** | Necesita instalar una herramienta, con tu aprobación |
| Texto agrandado del sistema en el celular | **Pendiente** | Necesita un celular real |
| Prueba en un celular de gama baja (animaciones) | **Pendiente** | Necesita un celular real |

**Recorrido con teclado (Tab y Enter):**

| Tarea | Tabulaciones | Foco al llegar |
|---|---|---|
| Ingreso: llegar al perfil Dueño | 3 | |
| Caja: llegar a la búsqueda | 1 | |
| Abrir a Martina desde el resultado | 2 | El nombre de la clienta |
| Corte realizado | 1 | |
| Canjear 10 % de descuento (dos Enter) | 2 | "Confirmar: 10% de descuento" |
| Abrir el menú de la cuenta | 3 | Dentro de la hoja ("Cerrar"). Escape la cierra y el foco vuelve a "Barbería A" |
| Ir a Actividad, y de ahí a Mi local | 2 y 1 | El título de cada sección |
| Página del cliente: teléfono, Enter, "Cambiar teléfono" | 1 y 1 | Vuelve al campo del teléfono, vacío |

**Enlace para saltar al contenido** (`SCREEN_SPECIFICATIONS.md`, decisión 3): con el foco que llega al título de cada pantalla, el contenido queda a 1 o 2 tabulaciones. La medición respalda la recomendación de no agregarlo.

## 5. Hallazgos nuevos

| # | Hallazgo | Gravedad | Propuesta |
|---|---|---|---|
| H1 | **Barras fijas con zoom alto.** A 320 × 256 (equivale a un zoom del 400 % en PC), la ficha del cliente tapa 137 de 256 px con la barra de acción y la navegación inferior. Con zoom de 200 % (640 × 400) son 137 de 400. No incumple WCAG, pero deja poco lugar para leer | Baja | Con poca altura (`max-height: 500px`), dejar de fijar la barra de acción |
| H2 | **El error del teléfono no queda unido al campo.** Se anuncia (región `status`), pero el campo no tiene `aria-invalid` ni `aria-describedby`. `ACCESSIBILITY.md` lo dejó para la Etapa 6, pero no estaba en los pasos del plan | Baja | Unir el error al campo en `Field`, para todas las pantallas |
| H3 | **Foco parcialmente bajo la navegación** en Actividad: 2 de 12 elementos, al bajar con Tab, quedan en parte debajo de la barra inferior. Cumple 2.4.11 (AA), que pide que no quede tapado del todo. `ACCESSIBILITY.md` también pedía revisar esto en la Etapa 6 | Baja | `scroll-padding-bottom` con `--nav-height` en las pantallas con navegación inferior, como ya tiene la barra de acción |

## 6. Oportunidades de `AUDIT.md`

| # | Oportunidad | Estado |
|---|---|---|
| O1 | Cliente que vuelve: los puntos primero | **Hecho** (paso 5). Antes empezaban a 448 px; ahora el bloque termina a 306 px a 360 × 640 |
| O2 | Los puntos como momento principal | **En parte:** número a 5,4 rem y primero en la pantalla. Sin otro tratamiento de marca |
| O3 | Actividad: bajar el peso de **Anular** | **Sin hacer.** Es la decisión abierta 1, sin aprobar |
| O4 | Respuesta al sumar y canjear | **Hecho** (paso 6): saldo resaltado 600 ms, además del aviso |
| O5 | Salir de la tarjeta blanca repetida | Sin hacer. No estaba en el plan |
| O6 | Usar el ancho de PC en Actividad y Mi local | Sin hacer. No estaba en el plan |
| O7 | Siluetas en lugar de "Cargando…" | Sin hacer. `ANIMATION_GUIDELINES.md` pide no animar las esperas |
| O8 | Formularios de premios y precios más compactos | Sin hacer. No estaba en el plan |
| O9 | Mostrar la marca al elegir el color | Sin hacer. No estaba en el plan |

## 7. Decisiones que siguen abiertas

De `SCREEN_SPECIFICATIONS.md`, sección 4:

1. **Actividad del dueño** (3,3 pantallas). Sin aprobar.
2. **Textos de `errors.ts`.** Sin aprobar.
3. **Enlace para saltar al contenido.** La prueba de teclado respalda no agregarlo.
4. **Peso de la página del cliente.** Cerrada en el paso 8.

Y los hallazgos H1 a H3 de este documento.

## 8. Cambios de la Etapa 6

12 commits en `main`, sin publicar. Cada push actualiza la demo pública.

| Commit | Paso |
|---|---|
| `9eadfb4` | Documentación de las Etapas 1 a 5 |
| `a0b25cf`, `e7520b0` | 0: Playwright, capturas "antes" y prueba del asistente |
| `e9bf8b3` | 1: tokens nuevos, texto de ejemplo (P2) y foco |
| `45282cc` | 2: colores de `app.css` a tokens |
| `c220caa` | 3: P1, P3 y P4 |
| `2769c8c`, `35d66e2` | 4: escalas de letra, espacio, radio y capas |
| `51a4dec` | 5: los puntos primero |
| `20fabf1` | 6: movimiento |
| `73ad4d1` | 7: estilos en línea a clases |
| `c950828` | 8: medición del peso |

Las capturas "después" están en `assets/screenshots/despues-*.jpg`, y [comparacion.html](comparacion.html) las muestra al lado de las de antes.
