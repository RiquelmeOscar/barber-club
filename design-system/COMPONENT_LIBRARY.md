# Biblioteca de componentes

> **Identidad anterior.** Desde el 24/12/2026 rige [IDENTIDAD_ESPEJO.md](IDENTIDAD_ESPEJO.md). Los colores, letras y medidas de este documento son históricos; las reglas de uso siguen vigentes.

**Etapa 4. Fecha: 21/12/2026.** Describe los componentes que **existen hoy** en `apps/web/src`, cómo deben usarse y qué hay que corregir en cada uno. No agrega componentes: la dirección A conserva la identidad y el cambio aprobado ("los puntos primero") se resuelve reordenando piezas existentes.

Marcas: **Hoy** es lo que hace el código. **Etapa 6** es un cambio aprobado o propuesto que todavía no se aplicó.

## 1. Reglas generales

1. **Reutilizar antes de crear.** Antes de escribir un componente nuevo, revisar esta lista (`barber-club-ux-movil`).
2. **Solo tokens.** Ningún color, tamaño, espacio ni radio escrito a mano (`DESIGN_TOKENS.md`).
3. **Sin estilos en línea, salvo valores dinámicos.** Hoy hay 19 `style=`:
   - **4 se quedan**, porque dependen de los datos: el color del dueño (`--shop`) en `Hero`, en la página del cliente y en el panel, y el ancho de la barra de avance.
   - **Los fijos ya no existen** (Etapa 6, paso 7): eran 14 y pasaron a clases (`.block`, `.mt-2` a `.mt-4`, `.actions.center`, `.full-row`, `.points-field`). `tests/inline-styles.test.ts` falla si vuelve a aparecer uno.
4. **Datos de usuarios como texto.** Nunca `dangerouslySetInnerHTML` (`CLAUDE.md`, regla 10).
5. **Celular primero.** Cada componente se diseña a 360 px. En PC cambia la disposición, no el contenido.

## 2. Estructura de página

| Componente | Archivo | Qué es | Dónde se usa |
|---|---|---|---|
| `.wrap` (`.wide`) | `app.css` | Columna centrada de 720 px (960 px con `.wide`), con `gap` de 16 px | Todas las páginas |
| `.stack`, `.row`, `.grid2`, `.actions` | `app.css` | Pila vertical, fila que se ajusta, grilla de dos columnas y grupo de botones | Formularios y paneles |
| `.panel` | `app.css` | Superficie con borde, radio y sombra | 21 usos |
| `.duo` | `app.css` | Lista y ficha lado a lado en pantallas anchas | Caja en PC |

**Reglas:**
- Un `.panel` agrupa una tarea, no cada dato. Si una pantalla tiene más de tres paneles seguidos, revisar si sobran.
- `.duo` solo en PC. En el celular, la lista y la ficha son pantallas separadas, con su propia URL.

**Corregir en la Etapa 6:**
- **P1:** en la Caja en PC, `.duo` mide 1111 px en vez de 832 y aparece una doble barra de desplazamiento. La causa es `.sr-only` con `position: absolute`, sin un ancestro posicionado dentro de la lista. Solución probable, a verificar en la Etapa 6: `position: relative` en la columna que desplaza.

## 3. Encabezados

### `Hero` (`components/ui.tsx`)

Encabezado de las páginas públicas y de entrada: frase, nombre y franja.

- **Props:** `eyebrow` (frase), `title`, `color` (pinta la franja con el color del dueño), `narrow`, `children` (navegación opcional).
- **Efecto:** cambia el título de la pestaña.
- **Usos:** 6. Página del cliente, inicio, ingreso, invitación, privacidad y tarjeta.
- **Etapa 6:** la frase deja de ir en mayúsculas espaciadas (`DESIGN_DIRECTION.md`, sección 2). Los colores sueltos pasan a `--on-navy-*`.

### `TopBar`, `ShopBar` y `AccountMenu` (`components/TopBar.tsx`, `panel/Shell.tsx`)

Barra de una línea del panel del equipo: nombre de la barbería, rol y franja fina.

- Tocar el nombre abre una hoja (`<dialog>`) con lo que no es trabajo diario: cambiar de barbería, ver como cliente y cerrar sesión.
- El contenido de la hoja se monta al abrirla, para no cargar datos que nadie pidió.
- **Reglas:**
  - El rol se muestra porque una persona puede tener roles distintos en cada barbería.
  - Quien tiene una sola barbería no ve "Cambiar de barbería".

### Franja (`.pole`)

El único adorno de la identidad. Diagonales de `--shop`, blanco y azul.

- 10 px en el encabezado y 6 px en la barra del panel.
- **Regla:** no se usa en otro lugar ni con otros colores. No transmite información.
- **Etapa 6:** blanco y azul pasan a `--stripe-white` y `--stripe-blue`.

## 4. Navegación

### `MainNav` (`.appnav`, `panel/Shell.tsx`)

- **En el celular:** barra inferior fija de 60 px más el área segura.
- **En PC (900 px o más):** columna lateral.
- Muestra solo las secciones que permite el rol: tres como máximo hoy (Caja, Actividad y Mi local), dentro del límite de cuatro de `barber-club-ux-movil`.
- La sección actual lleva `aria-current="page"`, texto en `--ink` y una línea de `--accent`.
- Íconos SVG propios con `aria-hidden`, siempre acompañados de texto.

### `Back` (`.back`)

Enlace "‹ Sección" para volver de una pantalla de segundo nivel. Mide 44 px o más.

### `.menu`

Lista de enlaces o botones de 56 px de alto, con separadores.

- **Usos:** "Mi local", el menú de la cuenta y la lista de clientes de la Caja.
- En la Caja, el cliente abierto al lado lleva `aria-current` y una línea izquierda de `--accent`.

## 5. Acciones

### Botón (`.btn`)

| Variante | Clase | Uso | Hoy |
|---|---|---|---|
| Principal | `.btn` | **Una por pantalla.** Fondo `--accent` | 45 usos de `.btn` en total |
| Secundario | `.btn.ghost` | Todo lo demás. Borde `--field-line` | 26 usos |
| Grande | `.btn.big` | La acción de la barra fija: **Corte realizado**, **Atender a otro**, **Anotar en el club** | 60 px de alto, ancho completo |
| Armado | `.btn.armed` | Segundo paso de `ConfirmButton`. Fondo `--ok` | |
| Armado destructivo | `.btn.armed.danger` | Segundo paso de una acción que borra o anula | Fondo `--accent` |
| Deshabilitado | `:disabled` | Mientras la acción trabaja o si no se puede usar | Opacidad 0,5 |

**Reglas:**
- El texto dice lo que pasa: "Canjear", "Anotar a 11 5555-1234", nunca "Aceptar".
- Mínimo 44 × 44 px y 8 px de separación.
- Mientras trabaja, el botón queda deshabilitado. El resultado se anuncia con un aviso flotante.
- Dos botones rojos en la misma vista compiten: el segundo pasa a `.ghost`.

**Etapa 6:** agregar estados `:hover` (solo con puntero fino) y `:active` (respuesta al toque), hoy inexistentes. Ver `ANIMATION_GUIDELINES.md`.

### `ConfirmButton` (`components/ui.tsx`)

Doble toque para acciones con consecuencias: canjear, anular y quitar.

1. El primer toque cambia el texto a **Confirmar** y el estilo a armado.
2. El segundo toque, si pasan más de 350 ms, ejecuta la acción. Así un doble toque accidental no confirma.
3. Vuelve solo al estado inicial a los 4 segundos.

- `label` agrega el objeto a la etiqueta accesible ("Canjear: Corte gratis").
- **Regla:** no reemplazarlo por un diálogo de confirmación. Es más rápido y protege lo mismo (RN-08).

### `ReasonForm` (`components/ui.tsx`)

Pide un motivo en el mismo lugar de la acción: anular, forzar un corte o ajustar.

- El campo enfoca solo.
- El botón queda deshabilitado mientras el motivo está vacío.
- **Regla:** el motivo es obligatorio por regla de negocio (RN-05, RN-10 y RN-11). No se saltea.

### Barra de acción fija (`.actionbar`)

En el celular, la acción de la ficha queda fija sobre la navegación, al alcance del pulgar.

- Después de sumar, muestra el saldo nuevo y **Atender a otro**.
- Si hay que esperar entre cortes, muestra el motivo. Al dueño le ofrece también **Sumar igual**.
- En PC deja de ser fija.
- Reserva espacio abajo (`padding-bottom` y `scroll-padding-bottom`) para no tapar campos.

## 6. Formularios

### `Field` (`components/ui.tsx`)

Etiqueta visible más el control, más una ayuda opcional unida con `aria-describedby`. Es el único modo de crear un campo: 24 usos.

**Controles nativos (`input`, `select`):**
- 44 px de alto y letra de 16 px. Con menos, iOS hace zoom.
- Fondo `--field` y borde `--field-line` (3,28 contra el fondo).
- Teclado correcto: `type="tel"` para teléfonos, `inputMode="numeric"` para números y `type="search"` en la Caja.

**`.check`:** casilla de 24 px dentro de una etiqueta de 44 px de alto. Se usa para el consentimiento al anotar.

**`.item` y `.item.two`:** filas editables de premios y servicios. En el celular pasan a dos columnas.

**`UnsavedGuard` (`panel/UnsavedGuard.tsx`):** pregunta antes de salir de una pantalla con cambios sin guardar, con una hoja que ofrece **Seguir editando** (principal) y **Salir sin guardar**.

**Corregir en la Etapa 6:**
- **P2:** el texto de ejemplo usa el gris del navegador, con contraste insuficiente. Agregar `::placeholder { color: var(--placeholder); }`.
- Un ejemplo nunca reemplaza a la etiqueta.

## 7. Contenido

| Componente | Qué es | Regla |
|---|---|---|
| `.list` | Filas con nombre a la izquierda y dato o acción a la derecha | El texto largo se corta con `overflow-wrap: anywhere`, nunca desborda |
| `.tag` (`.ok`, `.warn`) | Etiqueta de estado: "Disponible", "Faltan 40", "En pausa" | Siempre con texto. El color acompaña, no informa solo |
| `.bigpts` | Puntos en Barlow Condensed (`--number-xl`) | Un solo número protagonista por pantalla |
| `.bar` | Barra de avance hacia el próximo premio, con `role="progressbar"` | El avance también se dice en texto ("Te faltan 40 para Corte gratis") |
| `.cust-top` | Encabezado de la ficha: nombre, teléfono, visitas y puntos (`--number-lg`) | El número no crece: comparte la línea con nombres de hasta 40 letras |
| `.num`, `.pos`, `.neg` | Cifras de ancho fijo, verde para sumas y rojo para restas | Siempre con signo (+10, −50) |
| `.steps` | Avance del asistente de configuración | |
| `details` / `summary` | "Opciones del dueño" plegadas | Lo poco frecuente queda en segundo nivel |
| `.shops` / `.shop` | Tarjetas de barberías en el panel del administrador | |

**Etapa 6 (aprobado):** en la página del cliente que vuelve, el panel con `.bigpts` y `.bar` pasa a ser el primero. El formulario del teléfono se reemplaza por el enlace "¿No sos {nombre}? Cambiar teléfono". Ver `DESIGN_DIRECTION.md`, sección 2.

## 8. Estados

Toda pantalla necesita cargando, vacío y error (`CLAUDE.md`, regla 9).

| Componente | Estado | Comportamiento hoy | Corregir en la Etapa 6 |
|---|---|---|---|
| `Loading` | Cargando | "Cargando…" con `role="status"`. 12 usos | Nada |
| `Empty` | Vacío | Título en negrita y una indicación de qué hacer. 7 usos | **P4:** el título es un `<b>`, no un encabezado. Pasarlo a `<h2>` o `<h3>` según el contexto |
| `Message` | Página completa sin contenido: no existe o no tenés acceso | Un `Empty` dentro de un `.panel` | **P4:** lo mismo, y debería ser el `<h1>` de la página |
| `Failure` | Error dentro de una sección | Mensaje del servidor y **Reintentar**, con `role="alert"` | Nada |
| `PageFailure` | Error de toda la página | Distingue "No tenés acceso" de "No pudimos cargar". Ofrece **Reintentar** e **Ir al inicio** | Nada |
| `.stale` | Datos viejos mientras llegan los nuevos | Opacidad 0,6 con `aria-busy` | Nada |
| `.note` | Aviso: en pausa, sin conexión, invitación lista | Borde `--warn` y fondo `--warn-bg` | Nada |
| `InviteLink` | Link de invitación en modo local o demostración | Ofrece copiar y abrir | Nada |

## 9. Superposiciones

### Hoja (`.sheet` sobre `<dialog>`)


Se usa en el menú de la cuenta y en el aviso de cambios sin guardar.

- En el celular sale desde abajo, con radio de 16 px arriba. En PC es una caja centrada de 420 px.
- El `<dialog>` nativo atrapa el foco, cierra con Escape y devuelve el foco al cerrar.
- **Regla:** no usar otras ventanas modales. Para confirmar una acción alcanza con `ConfirmButton`.

### Aviso flotante (`ToastProvider`, `useToast`)

Confirma el resultado de una acción con texto concreto: "+10 pts para Lucas", "Canjeado: Corte gratis".

- Verde para éxito y rojo para error.
- Se lee con `role="status"`.
- Dura 3,4 s (5,5 s los errores).
- Con la barra de acción visible pasa arriba, para no taparla.
- **Regla:** el texto dice qué pasó y con quién. Nunca "Operación exitosa".
- **Etapa 6:** los colores pasan a `--toast-ok` y `--toast-error`.

## 10. Qué no se agrega

Por decisión de las Etapas 2 y 3:

- **Sin librerías de componentes** (shadcn/ui, Magic UI, Aceternity): requieren Tailwind.
- **Sin librería de íconos:** los tres íconos actuales son SVG propios. Lucide queda como opción si algún día hacen falta muchos más.
- **Sin componentes que insinúen funciones inexistentes:** calendarios, gráficos, niveles ni avisos por mensaje.
