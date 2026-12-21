# Plan de implementación

**Etapa 5. Fecha: 21/12/2026.** Orden, riesgos y criterios de aceptación para aplicar el sistema en la Etapa 6. Incluye solo lo aprobado en las Etapas 3 y 4. Las decisiones abiertas de `SCREEN_SPECIFICATIONS.md` (sección 4) entran únicamente si se aprueban.

## 1. Cómo se trabaja

1. **Un paso por vez y un commit por paso.** Cada paso se puede revertir solo, con `git revert`.
2. **Pruebas primero** (`CLAUDE.md`, regla 12). Primero se escribe la prueba del paso y se ve fallar; después, el código. Ningún paso se da por terminado con pruebas en rojo.
3. **Rama `main`, como hasta ahora.** Pero **cada push a `main` publica la demo pública en GitHub Pages** (`.github/workflows/pages.yml`). Por eso:
   - los commits se hacen en local;
   - se suben **por bloques ya verificados**, y cada push se confirma con el responsable antes de hacerlo.
4. **Una sola sesión escribe código por vez** (`AUDIT.md`, riesgos). Si hay otra sesión activa en la misma carpeta, se coordina antes de empezar.
5. **Antes y después.** Cada paso visible guarda capturas `antes-` y `despues-` a 390 × 844 en `design-system/assets/screenshots/`.
6. **Verificación de cada paso:**
   - `pnpm typecheck`, `pnpm lint` y `pnpm test` en verde;
   - `revisar-movil.js` con `ok: true`;
   - la lista de `UX_GUIDELINES.md`, sección 12, en lo que toque el paso.

## 2. Decisión previa: pruebas de interfaz

Hoy las 70 pruebas cubren lógica y base de datos, sin navegador. Nada detecta un botón roto, un foco perdido o un orden equivocado (`AUDIT.md`, riesgos). Los pasos 3 a 6 cambian justamente eso.

| Opción | Qué implica | A favor | En contra |
|---|---|---|---|
| **A. Playwright** (`@playwright/test`), recomendada | Instalar una dependencia de desarrollo y descargar un navegador (unos cientos de MB). Configurar `pnpm e2e`, que `CLAUDE.md` ya menciona | Prueba recorridos reales: sumar, canjear, anotar, foco y orden. Repetible antes de cada push | Requiere tu aprobación para instalar. Más tiempo en cada corrida |
| **B. Sin dependencias nuevas** | Pruebas de Vitest sobre CSS y funciones, más la verificación manual con `revisar-movil.js` | Cero instalación | El foco, el orden y los recorridos se verifican a mano, sin protección automática para el futuro |

**Recomendación: A**, con pocos recorridos: los de S2, S6 y S7, más el foco al abrir la ficha. Sin tu aprobación se sigue con B y se avisa qué queda sin cubrir.

## 3. Pasos

Orden pensado para que cada paso sea chico y que los arreglos sin cambio visual vayan primero.

### Paso 0. Preparación

- **Commit de la documentación de las Etapas 1 a 5:** `design-system/` completo, incluidos los bocetos y las fuentes, unos 180 kB.
- **Capturas `antes-`** de las pantallas que faltan: S6 en PC después de la demo, S8, S10 y S13.
- **Recorrer el asistente completo (S13),** que no se probó.
- **Si se aprueba la opción A:** instalar y configurar Playwright, con un primer recorrido que pase sobre el código actual.

**Aceptación:**
- [x] Documentación en Git.
- [x] Capturas guardadas.
- [x] Asistente recorrido.

### Paso 1. Tokens nuevos y P2

**Archivos:** `apps/web/src/styles/tokens.css` y `app.css`.

**Pruebas primero:** `tests/tokens.test.ts` lee `tokens.css`, calcula el contraste de cada par de `DESIGN_TOKENS.md` en claro y en oscuro, y falla si alguno queda por debajo de lo pedido. No necesita dependencias nuevas.

**Código:**
- agregar `--placeholder`, `--focus`, `--on-navy-*`, `--stripe-*`, `--toast-*`, `--scrim`, `--hover` y `--ok-wash`;
- `::placeholder { color: var(--placeholder); }`;
- `:focus-visible` con `--focus`.

**Cambio visible:** el texto de ejemplo de los campos se ve más oscuro (P2), y el contorno de foco en claro pasa a #2563eb.

**Aceptación:**
- [x] La prueba de contraste pasa.
- [x] El texto de ejemplo mide 5,33 en claro y 7,32 en oscuro.

### Paso 2. Colores sueltos a tokens

**Archivos:** `app.css` y `components/ui.tsx`.

**Pruebas primero:** la misma prueba verifica que `app.css` no tenga valores hexadecimales: los colores solo viven en `tokens.css`.

**Código:** los 8 colores escritos a mano pasan a tokens.

**Cambio visible:** ninguno. Las capturas `antes-` y `despues-` deben coincidir.

**Aceptación:**
- [x] Cero valores hexadecimales en `app.css`.
- [x] Capturas iguales en claro y en oscuro.

### Paso 3. Arreglos P1, P3 y P4

| Problema | Archivos | Prueba primero | Aceptación |
|---|---|---|---|
| **P1:** doble barra de desplazamiento en la Caja en PC | `app.css` | Playwright: a 1280 × 800, `document.documentElement.scrollHeight` no supera el alto de la ventana y `.duo` no supera la ventana menos la barra superior (832 px). Con la opción B, la misma medición a mano | La página no se desplaza; cada columna tiene su propia barra. Los resultados se siguen anunciando |
| **P3:** foco perdido al cambiar de pantalla | `panel/CustomerScreen.tsx` y `panel/Shell.tsx` | Playwright: después de tocar un cliente, `document.activeElement` es el `<h2>` con su nombre. Al pasar de una sección a otra del panel, es el `<h2>` de la sección | Funciona con teclado y en el celular. El foco no se mueve al sumar un corte ni al recargar datos |
| **P4:** estados sin encabezado | `components/ui.tsx` | Playwright o revisión de `Empty` y `Message`: tienen encabezado | `Message` usa `<h1>`. `Empty` recibe el nivel según el lugar. Un solo `<h1>` por página |

**Cambio visible:** solo P1, en PC.

### Paso 4. Escalas de tipografía, espacio y radios

**Archivos:** `tokens.css`, `app.css` y, en el paso 7, los estilos en línea.

**Pruebas primero:** la prueba de tokens verifica que `app.css` use solo los tamaños, espacios y radios de las escalas (`DESIGN_TOKENS.md`, secciones 3 a 5).

**Código:** reemplazar valores sueltos por tokens.

**Cambios visibles aprobados en la Etapa 4:**
- radio de paneles de 10 a 12 px;
- tamaños de letra unificados;
- espacios redondeados de 4 en 4.

**Riesgo:** el CSS es global y un cambio en `.panel` o `.btn` afecta a todas las pantallas. Se compara cada pantalla antes y después.

**Aceptación:**
- [x] `revisar-movil.js` da `ok: true` en todas las pantallas a 390 × 844 y 360 × 640.
- [x] Nombres de 40 letras sin desborde.
- [x] Claro y oscuro revisados: el contraste, con prueba en los dos temas; capturas en oscuro solo de la página del cliente y la Caja en PC.

### Paso 5. Los puntos primero (S2)

**Archivos:** `routes/Customer.tsx`, `docs/03-ux-pantallas-y-tarjeta.md` y la skill `barber-club-manual` (`references/flujos.md`).

**Pruebas primero:**
- **Con Playwright:** con un teléfono guardado, el número de puntos aparece antes que cualquier campo y termina antes de los 640 px a 360 × 640. "Cambiar teléfono" borra el teléfono guardado y muestra el formulario. La primera visita sigue mostrando el formulario arriba.
- **Con la opción B:** se extrae a una función pura qué bloques se muestran y en qué orden según el estado, y se prueba con Vitest.

**Código:** según `SCREEN_SPECIFICATIONS.md`, S2. Se decide el tamaño del número (`--number-xl`, 4,6 o 5,4 rem), midiendo a 360 px.

**Aceptación:**
- [x] Puntos dentro de la primera pantalla a 360 × 640.
- [x] 0 toques para ver los puntos.
- [x] `docs/03` y el manual actualizados en el mismo commit.

### Paso 6. Movimiento y respuesta al toque

**Archivos:** `tokens.css`, `app.css` y `panel/CustomerScreen.tsx` (resaltado del saldo).

**Pruebas primero:** la prueba de tokens verifica que, con `prefers-reduced-motion`, las duraciones sean 0. Con Playwright: el saldo nuevo se ve al instante, sin esperar la animación.

**Código:** según `ANIMATION_GUIDELINES.md`, sección 3:
- `:active` en botones;
- `:hover` solo con puntero fino;
- transición al armar `ConfirmButton`;
- apertura de hojas con `@starting-style`;
- resaltado del saldo con `--ok-wash`;
- transición del ancho de la barra.

**Aceptación:**
- [x] Ninguna animación supera los 200 ms, salvo el resaltado.
- [x] Sumar un corte no se hace más lento.
- [x] Con el movimiento reducido, todo cambia al instante.

### Paso 7. Estilos en línea fijos

**Archivos:** los 15 `style=` fijos de `COMPONENT_LIBRARY.md`, regla 3.

**Pruebas primero:** una prueba recorre `apps/web/src` y falla si encuentra `style=` fuera de los 4 dinámicos permitidos.

**Cambio visible:** ninguno, más allá de lo redondeado en el paso 4.

**Aceptación:**
- [x] Solo quedan los 4 dinámicos.

### Paso 8. Peso de la página del cliente (P5)

**Hoy:** 162,9 kB comprimidos. La página del cliente viaja en el archivo principal, junto con el panel, `zod` y `libphonenumber-js`.

1. **Medir** qué parte necesita realmente la página del cliente.
2. **Si separarla ahorra más de un 20 %,** proponer el cambio, sin efecto visual.

Es una decisión técnica: se presenta con números antes de hacerla (`SCREEN_SPECIFICATIONS.md`, decisión 4).

**Aceptación:**
- [x] Medición documentada (abajo).
- [x] El rediseño no sumó peso: igual o menos que 162,9 kB. **Aceptado con 0,09 kB de más** (163,01 kB): lo aprobaste en la Etapa 6, porque recortarlo no justificaba el cambio.

**Medición (Etapa 6, build de producción, mismo equipo y mismas dependencias):**

| Archivo que se descarga al entrar | Antes de la Etapa 6 (9eadfb4) | Paso 7 (73ad4d1) | Cambio |
|---|---|---|---|
| JavaScript principal, comprimido | 162,92 kB | 163,01 kB | +0,09 kB (+0,06 %) |
| CSS, comprimido | 3,73 kB | 4,53 kB | +0,80 kB (tokens, movimiento y clases nuevas) |

**De qué está hecho el JavaScript principal** (comprimido, medido separando cada paquete en un build aparte, sin cambiar la configuración del proyecto):

| Parte | kB | Lo necesita la página del cliente |
|---|---|---|
| `react-dom` | 65,3 | Sí |
| `react-router` | 31,8 | Sí |
| `libphonenumber-js` | unos 32 | Sí: normaliza el teléfono (regla 5 de `CLAUDE.md`) |
| `zod` | unos 24 | Sí: valida la respuesta de la consulta (`lookupResponseSchema`) |
| Código propio (rutas, componentes, `backend`) | unos 10 | En su mayor parte |

`libphonenumber-js` y `zod` se midieron solos, por eso son aproximados.

**Conclusión:** la premisa del paso no se cumple. El panel, la tarjeta, el ingreso, la administración y la privacidad **ya se cargan aparte** (`React.lazy` en `main.tsx`). El archivo principal es casi todo lo que la página del cliente necesita. Separarla en su propio archivo ahorraría menos del 1 %, lejos del 20 % pedido. No se hace.

Lo que sí bajaría el peso, cada una con su costo. Ninguna se hace sin tu aprobación:

| Opción | Ahorro estimado | Costo |
|---|---|---|
| `libphonenumber-js` con datos solo de Argentina | Unos 25 kB (15 %) | Dejaría de reconocer teléfonos de otros países. Toca la regla de teléfonos |
| `zod/mini` en lugar de `zod` | Unos 15 a 20 kB (10 %), sin medir | Reescribir los esquemas compartidos con el servidor y sus pruebas |
| No validar la respuesta en la página del cliente | Lo que `zod` no comparta con otras pantallas | Pierde una protección ante respuestas malformadas |

### Paso 9. Auditoría final (Etapa 7)

Se repite la auditoría de la Etapa 1 sobre el resultado:

- **Mediciones:** las de `AUDIT.md`, comparadas antes y después.
- **Pruebas pendientes de `ACCESSIBILITY.md`:** teclado completo, lectores de pantalla en un celular real, zoom al 200 % y revisión automática con aprobación.
- **Documentación:** actualizar los documentos de `design-system/` con lo que cambió al implementar.

**Hecho:** resultado en `FINAL_AUDIT.md`. Quedan pendientes las pruebas que necesitan un celular real y la revisión automática, que requiere tu aprobación.

## 4. Riesgos

| Riesgo | Nivel | Cómo se reduce |
|---|---|---|
| Cada push publica la demo pública | Alto | Commits en local. Push por bloques verificados y con tu confirmación |
| Otra sesión edita los mismos archivos | Alto | Una sesión escribe por vez. Revisar `git status` antes de cada paso |
| CSS global: un cambio afecta a todas las pantallas | Medio | Pasos chicos, capturas antes y después, y `revisar-movil.js` en todas las pantallas |
| Sin pruebas de interfaz (si no se aprueba Playwright) | Medio | Funciones puras probadas con Vitest y verificación manual documentada |
| Cambiar el orden de la página del cliente confunde a quien ya la conoce | Bajo | El cambio solo adelanta los puntos. Nada desaparece |
| Probado solo en un navegador de escritorio | Medio | Un celular real antes de cerrar la Etapa 7 |

## 5. Fuera de este plan

Requieren aprobación aparte (`SCREEN_SPECIFICATIONS.md`, sección 4):

- Actividad del dueño (3,3 pantallas).
- Textos de error de `errors.ts`.
- Enlace para saltar al contenido.
- Separar la página del cliente del archivo principal.
