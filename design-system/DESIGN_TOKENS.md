# Tokens de diseño

> **Identidad anterior.** Desde el 24/12/2026 rige [IDENTIDAD_ESPEJO.md](IDENTIDAD_ESPEJO.md). Los colores, letras y medidas de este documento son históricos; las reglas de uso siguen vigentes.

**Etapas 3 y 4. Fechas: 20 y 21/12/2026.** Dirección elegida: **A, Señalética** ([DESIGN_DIRECTION.md](DESIGN_DIRECTION.md)).

**Estado:** todos los tokens quedan definidos. Los colores se cerraron en la Etapa 3 y el resto en la Etapa 4, junto con [COMPONENT_LIBRARY.md](COMPONENT_LIBRARY.md).

No se modificó código. El archivo vigente sigue siendo `apps/web/src/styles/tokens.css`. Los cambios se aplican en la Etapa 6.

## 1. Principios

1. **Los mismos nombres de hoy.** La opción A conserva la identidad: se ordena lo que hay, no se renombra.
2. **Ningún color suelto en `app.css`.** Hoy hay 8 valores hexadecimales escritos a mano. Cada uno pasa a ser un token, para que el tema oscuro no se rompa.
3. **Cada par de colores se mide.** Los valores de este documento salen de un cálculo con la fórmula WCAG 2 sobre los colores reales.
4. **`--shop` es decorativo.** Lo elige el dueño, así que ningún texto ni botón depende de él.

## 2. Color

### Tokens existentes: se mantienen

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `--bg` | #eef1f6 | #0a1424 | Fondo de la página |
| `--surface` | #ffffff | #12223a | Paneles, listas, barras fijas |
| `--field` | #f6f8fc | #0d1b2f | Fondo de los campos y del riel de la barra |
| `--field-line` | #7a8aa8 | #5d7296 | Borde de campos y botones secundarios |
| `--ink` | #0f1f38 | #eaf0f9 | Texto principal |
| `--muted` | #56678a | #97aac7 | Texto secundario |
| `--line` | #d5dde9 | #25395b | Separadores, sin función de control |
| `--navy` | #10213a | #0d1a2e | Encabezado y barra superior |
| `--accent` | #c8312b | #ff6b61 | Acción principal, error, número negativo |
| `--accent-ink` | #ffffff | #2a0a08 | Texto sobre `--accent` |
| `--blue` | #1f4f9c | #7aa6f5 | Enlaces |
| `--ok` | #17744a | #4cc58a | Premio disponible, número positivo, confirmación |
| `--ok-ink` | #ffffff | #05281a | Texto sobre `--ok` |
| `--warn` | #8a5100 | #f0b04a | Borde de avisos |
| `--warn-bg` | #fff4dc | #2b2413 | Fondo de avisos |
| `--shop` | elegido por el dueño, #c8312b por defecto | igual | Franja y barra de avance |

En el boceto se probó `--muted` #4f6082, pero no hace falta: el valor actual cumple (5,01 sobre `--bg`). Se mantiene #56678a.

### Tokens nuevos

Reemplazan valores escritos a mano en `app.css` o cubren lo que hoy falta.

| Token | Claro | Oscuro | Reemplaza | Motivo |
|---|---|---|---|---|
| `--placeholder` | #56678a (= `--muted`) | #97aac7 (= `--muted`) | Gris del navegador (#757575) | **Corrige P2:** pasa de 4,33 a 5,33 en claro y de 3,75 a 7,32 en oscuro |
| `--focus` | #2563eb | #9cc3ff | #3b82f6 en los dos temas | Sube de 3,25 a 4,57 sobre `--bg` en claro, y de 5,02 a 10,25 en oscuro |
| `--on-navy` | #ffffff | #ffffff | `#fff` en `.hero` y `.topbar` | Texto sobre el encabezado |
| `--on-navy-muted` | #c2cad6 | #c2cad6 | `.hero .eyebrow` | 9,77 sobre `--navy` |
| `--on-navy-soft` | #dfe5ee | #dfe5ee | `.hero p`, `.topbar .role` | 12,75 sobre `--navy` |
| `--on-navy-focus` | #9cc3ff | #9cc3ff | Foco dentro del encabezado | 8,97 sobre `--navy` |
| `--stripe-blue` | #1f4f9c | #1f4f9c | Azul de la franja | Igual en los dos temas, como la tarjeta impresa |
| `--stripe-white` | #ffffff | #ffffff | Blanco de la franja | Igual que arriba |
| `--toast-ok` | #17744a | #17744a | Aviso de éxito | 5,78 con texto blanco |
| `--toast-error` | #a3211c | #a3211c | Aviso de error | 7,52 con texto blanco |
| `--scrim` | rgb(0 0 0 / 0.55) | igual | Fondo detrás de las hojas | Sin cambio de valor |
| `--toast-ink` | #ffffff | #ffffff | Texto blanco del aviso flotante | Agregado en la Etapa 6: el texto del aviso no depende del encabezado |
| `--paper` | #ffffff | #ffffff | Fondo de la vista previa de la tarjeta | Agregado en la Etapa 6: la tarjeta impresa es blanca en los dos temas |
| `--hover` | #f6f8fc (= `--field`) | #0d1b2f (= `--field`) | Nuevo | Fondo de botones secundarios y filas de menú al pasar el puntero. Texto encima: 15,51 en claro y 15,09 en oscuro |
| `--ok-wash` | #dff3e8 | #173b2c | Nuevo | Resaltado del saldo después de sumar o canjear. Texto principal encima: 14,23 en claro y 10,79 en oscuro; secundario: 4,89 y 5,23 |

### Contraste medido

Fórmula WCAG 2. Se pide 4,5 para texto y 3 para controles.

| Par | Claro | Oscuro |
|---|---|---|
| `--ink` sobre `--bg`, `--surface` y `--field` | 14,57 a 16,49 | 13,93 a 16,10 |
| `--muted` sobre `--bg` / `--surface` / `--field` | 5,01 / 5,67 / 5,33 | 7,81 / 6,76 / 7,32 |
| `--accent` como texto sobre `--surface` | 5,34 | 5,72 |
| `--blue` sobre `--surface` / `--bg` | 7,90 / 6,98 | 6,54 / 7,55 |
| `--ok` como texto sobre `--surface` | 5,78 | 7,34 |
| `--warn` sobre `--warn-bg` | 5,90 | 8,07 |
| `--accent-ink` sobre `--accent` | 5,34 | 6,57 |
| `--ok-ink` sobre `--ok` | 5,78 | 7,29 |
| `--field-line` sobre `--field` / `--surface` (control) | 3,28 / 3,48 | 3,55 / 3,28 |
| Barra roja por defecto sobre `--field` | 5,03 | **3,23, justo** |
| `--focus` sobre `--bg` / `--surface` | 4,57 / 5,17 (antes 3,25 / 3,68) | 10,25 / 8,87 (antes 5,02 / 4,34) |

**Pares justos:**

- **Barra roja en oscuro (3,23):** cumple con poco margen. Como el color lo elige el dueño, no se ajusta: se garantiza con el borde del riel y el texto "Te faltan N".
- **Foco en claro:** el azul actual (#3b82f6) cumplía con 3,25. En la Etapa 4 se eligió #2563eb (4,57) para tener margen.

## 3. Tipografía

Las familias no cambian: **Barlow Condensed 700** en títulos y números, **Barlow 400 a 600** en el texto. Ya están autoalojadas.

Hoy hay 15 tamaños distintos (`AUDIT.md`). Se reducen a 9:

| Token | Tamaño | Uso | Hoy |
|---|---|---|---|
| `--text-xs` | 0,8 rem | Etiquetas de estado (`.tag`), frase del encabezado | 0,78 y 0,8 |
| `--text-sm` | 0,875 rem | Texto secundario, navegación | 0,875, 0,9 y 0,95 |
| `--text-md` | 1 rem | Texto, campos y botones. Nunca menos en campos | 1 |
| `--text-lg` | 1,25 rem | Subtítulos (h3), botón grande | 1,2 y 1,25 |
| `--title-sm` | 1,5 rem | Nombre en la barra superior | 1,4 y 1,5 |
| `--title-md` | 1,8 rem | Títulos de panel (h2), nombre del cliente | 1,7 y 1,8 |
| `--title-lg` | clamp(2,2 rem, 9vw, 3,4 rem) | Nombre de la barbería | Igual |
| `--number-lg` | 3 rem | Puntos en la ficha de la Caja, al lado del nombre | 3 (sin cambio; el boceto usó 3,4 rem pero no se probó con nombres de 40 letras) |
| `--number-xl` | 5,4 rem | Puntos en la página del cliente | 4,6. Decidido en la Etapa 6: a 360 × 640 el bloque de puntos termina a 306 px (295 con 4,6 rem), y los premios y "Cambiar teléfono" siguen entrando en la primera pantalla |

| Token | Valor | Uso |
|---|---|---|
| `--leading-body` | 1,45 | Texto (hoy en `body`) |
| `--leading-title` | 1,05 | Títulos (hoy en h1 a h3) |
| `--weight-body` / `--weight-strong` | 400 / 600 | Texto y énfasis. 500 solo en la navegación del encabezado |
| `--weight-display` | 700 | Barlow Condensed |

Los números van siempre con cifras de ancho fijo (`tabular-nums`). La frase de la barbería deja de ir en mayúsculas espaciadas (`DESIGN_DIRECTION.md`, sección 2).

## 4. Espacio

Hoy hay 10 separaciones distintas. Se usa una escala de 4 en 4:

| Token | Valor | Reemplaza |
|---|---|---|
| `--space-1` | 4 px | 2, 4 y 6 |
| `--space-2` | 8 px | 8 y 10 |
| `--space-3` | 12 px | 12 y 14 |
| `--space-4` | 16 px | 16 y 18 |
| `--space-5` | 20 px | 20. Agregado en la Etapa 6: separación arriba de los subtítulos (h3) y margen inferior de las hojas, que no cambian |
| `--space-6` | 24 px | 22 y 24 |
| `--gutter` | sin cambio | Márgenes laterales con área segura |

**Reservas para las barras fijas del celular** (agregadas en la Etapa 6): `--nav-height` 60 px (navegación inferior) y `--actionbar-height` 146 px (barra de acción). El espacio libre al pie de la página se calcula sumándolas con `--space-6`, en lugar de escribir 84 y 230 px.

Separación mínima entre controles: `--space-2` (8 px), según `barber-club-ux-movil`.

## 5. Radios, sombras y capas

| Token | Valor | Uso | Hoy |
|---|---|---|---|
| `--radius-sm` | 6 px | Avisos, vista previa de la tarjeta | 6 |
| `--radius-md` | 8 px | Campos, botones, avisos flotantes | 8 y 9 |
| `--radius-lg` | 12 px | Paneles | 10 (el boceto A usó 12 y 14) |
| `--radius-sheet` | 16 px | Hojas inferiores | 16 |
| `--radius-pill` | 999 px | Etiquetas y barra de avance | 99 |
| `--shadow` | sin cambio | Paneles | Igual |
| `--shadow-raised` | 0 -6px 18px rgb(0 0 0 / 0.18) | Barra de acción fija | Escrito a mano |
| `--shadow-toast` | 0 6px 24px rgb(0 0 0 / 0.3) | Aviso flotante | Escrito a mano |
| `--z-actionbar`, `--z-nav`, `--z-toast` | 9, 10, 20 | Orden de capas | Escritos a mano |

## 6. Movimiento

Hoy hay una sola transición: la del aviso flotante, de 0,2 s. Qué se anima y qué no está en [ANIMATION_GUIDELINES.md](ANIMATION_GUIDELINES.md).

| Token | Valor | Uso |
|---|---|---|
| `--dur-fast` | 120 ms | Respuesta al toque: botón presionado, cambio de estado |
| `--dur` | 200 ms | Entrar y salir: aviso flotante, hojas |
| `--ease` | cubic-bezier(0.2, 0, 0, 1) | Curva única |
| `--dur-highlight` | 600 ms | Resaltado del saldo en la ficha. Agregado en la Etapa 6: el verde se mantiene el 40 % del tiempo y después se desvanece con `ease-out`, porque con `--ease` desaparecía antes de verse |

Con `prefers-reduced-motion: reduce`, las duraciones pasan a 0.

## 7. Qué cambia en el código (Etapa 6)

1. `tokens.css`: agregar los tokens nuevos de la sección 2. Los valores existentes no cambian.
2. `app.css`:
   - reemplazar los 8 colores escritos a mano por tokens;
   - agregar `::placeholder { color: var(--placeholder); }`;
   - usar `--focus` en `:focus-visible`.
3. Tipografía, espacio, radios, sombras y movimiento: reemplazar los valores sueltos por estos tokens, pantalla por pantalla, según `IMPLEMENTATION_PLAN.md` (Etapa 5).
4. La tarjeta impresa (`lib/card.ts`) no cambia, porque la opción A conserva sus colores.
