# Especificación de pantallas

**Etapa 5. Fecha: 21/12/2026.** Describe cada pantalla que **existe hoy** (`apps/web/src/main.tsx` y `panel/sections.ts`): para qué sirve, cómo se ordena en el celular y en PC, sus estados y qué cambia en la Etapa 6.

No agrega pantallas, funciones ni cambios de estructura, salvo el aprobado en la Etapa 3: los puntos primero en la página del cliente.

**Fuentes de los números:**
- **Medido:** mediciones de `AUDIT.md`, en un navegador de escritorio con tamaño de celular.
- **Contado en el código:** toques contados leyendo el recorrido en el código, sin cronómetro.

## 1. Reglas comunes

Valen para todas las pantallas, salvo que se diga otra cosa.

- **Diseño a 360 px**, ampliado con `min-width`. En PC: mismo contenido y mismo orden (`UX_GUIDELINES.md`).
- **Solo tokens** de `DESIGN_TOKENS.md` y componentes de `COMPONENT_LIBRARY.md`.
- **Una acción principal** como `.btn` (o `.btn.big` en la barra fija). Lo demás va como `.btn.ghost`.
- **Estados obligatorios:** cargando, vacío y error. Donde haya movimientos, también "en pausa" y "sin conexión".
- **Accesibilidad:** al cambiar de pantalla, el foco va al encabezado nuevo (P3). Un `<h1>` por página (`ACCESSIBILITY.md`).
- **Cada cambio se verifica** con la lista de `UX_GUIDELINES.md`, sección 12.

## 2. Mapa

| # | Pantalla | Ruta | Quién | Frecuencia |
|---|---|---|---|---|
| S1 | Inicio | `/` | Todos | Una vez, o al tener varias barberías |
| S2 | Página del cliente | `/b/<slug>` | Cliente | Cada visita al local |
| S3 | Privacidad | `/privacidad` | Cliente | Rara vez |
| S4 | Ingreso | `/login` | Equipo y administrador | Al empezar el día [?] |
| S5 | Invitación | `/invitacion` | Persona invitada | Una vez |
| S6 | Caja: buscar | `/panel/<slug>` | Dueño y barbero | Cada corte |
| S7 | Caja: ficha y anotar | `/panel/<slug>/cliente` | Dueño y barbero | Cada corte |
| S8 | Actividad | `/panel/<slug>/actividad` | Dueño, barbero y soporte | Varias veces por día [?] |
| S9 | Mi local | `/panel/<slug>/local` | Dueño y soporte | Rara vez |
| S10 | Ajustes: servicios, premios, puntos y datos del local | `/panel/<slug>/local/…` | Dueño y soporte | Rara vez |
| S11 | Equipo | `/panel/<slug>/local/equipo` | Dueño y soporte | Rara vez |
| S12 | Pausar | Dentro de Mi local | Dueño y soporte | Rara vez |
| S13 | Asistente de configuración | Panel de una barbería nueva | Dueño | Una vez |
| S14 | Tarjeta QR | `/tarjeta/<slug>` | Dueño | Rara vez |
| S15 | Plataforma | `/admin` y `/admin/nueva` | Administrador | Rara vez |
| S16 | Página inexistente | Cualquier otra | Todos | Por error |

Las frecuencias marcadas con [?] son suposiciones, no mediciones.

## 3. Pantallas

### S2. Página del cliente (prioridad alta)

**Tres preguntas:**
1. **Dónde estoy:** el nombre de la barbería en el encabezado.
2. **Qué hago:** ver mis puntos y cuánto me falta.
3. **Cómo sigo:** "Para canjear, mostrá esta pantalla en la caja".

**Orden en el celular, cliente que vuelve (Etapa 6, aprobado):**
1. `Hero`: frase en texto normal, nombre y franja.
2. Panel de puntos: "Hola, {nombre}", número en `--number-xl`, barra de avance y "Te faltan N para {premio}". Si el club está en pausa, el aviso va arriba del número.
3. Premios: lista con "Disponible" o "Faltan N", y "Para canjear, mostrá esta pantalla en la caja".
4. Enlace "¿No sos {nombre}? Cambiar teléfono", aprobado en la Etapa 3 (`DESIGN_DIRECTION.md`, sección 2). Reemplaza al formulario y a "Olvidar mi teléfono en este celular": borra el teléfono guardado y muestra el formulario. Así, el texto de Privacidad ("Podés borrarlo desde la misma pantalla") sigue siendo cierto.
5. Últimos movimientos.
6. Cómo sumás puntos, precios y el enlace de privacidad, sin cambios.

**Primera visita (sin teléfono guardado):** el orden actual se mantiene. Primero el formulario "Mis puntos", con el campo y **Ver mis puntos**, y debajo las reglas y los precios.

**PC:** la misma columna de 720 px.

**Estados:**

| Estado | Qué se ve |
|---|---|
| Cargando la barbería | "Cargando…" |
| Buscando los puntos | "Buscando tus puntos…" dentro del formulario. Si el teléfono está guardado, debajo del encabezado |
| No anotado | "Todavía no estás en el club. Pedile a tu barbero que te anote, son diez segundos." |
| Teléfono inválido | Mensaje de `errors.ts` debajo del campo |
| Demasiados intentos | "Probaste muchas veces. Esperá un minuto y volvé a intentar." |
| Verificación | **Soy una persona** |
| En pausa | Aviso arriba de los puntos |
| Barbería inexistente | `Message` "No encontramos esa barbería" |
| Error | `PageFailure` |

**Medidas:**

| | Antes | Objetivo |
|---|---|---|
| Toques para ver los puntos (cliente que vuelve) | 0 (contado en el código) | 0 |
| Dónde empiezan los puntos (390 × 844) | 448 px (medido) | Terminan antes de 640 px, también a 360 × 640 (el boceto marcó unos 310 px) |
| JavaScript comprimido | 162,9 kB (medido el 21/12, build de producción, no `build:demo`) | No crecer con el rediseño (P5) |

**Cambios en la Etapa 6:** puntos primero, `--placeholder` (P2), la frase en texto normal, los tokens y el resaltado del número cuando cambia.

**Documentos que se actualizan en el mismo cambio:** `docs/03` (flujo F1 y pantalla del cliente) y `barber-club-manual` (`references/flujos.md`, que nombra "Olvidar mi teléfono en este celular").

### S6. Caja: buscar (prioridad alta)

**Tres preguntas:**
1. **Dónde estoy:** la barbería y el rol en la barra superior, y "Caja" marcada en la navegación.
2. **Qué hago:** buscar un cliente o anotar uno nuevo.
3. **Cómo sigo:** tocar al cliente.

**Orden en el celular:**
1. Campo "Nombre o teléfono del cliente" (`type="search"`).
2. Lista de clientes (`.menu`): nombre, teléfono, visitas y puntos.
3. Si no hay resultados y lo escrito es un teléfono: `Empty` "No está en el club" con **Anotar a {teléfono}**.

**PC (900 px o más):** `.duo`, con la lista a la izquierda y la ficha (S7) a la derecha. Sin ficha abierta: `Empty` "Elegí un cliente".

**Estados:** cargando, sin clientes ("Todavía no hay clientes…"), sin resultados, datos viejos (`.stale`), error con **Reintentar** y en pausa (no se puede anotar).

**Medidas:**

| Tarea | Antes (contado en el código) | Objetivo |
|---|---|---|
| Sumar un corte a un cliente existente | Tocar el campo, escribir, tocar al cliente y tocar **Corte realizado**: 3 toques más lo escrito. Si hay un solo resultado, Enter abre la ficha | Igual o menos. Menos de 10 s (`docs/03`) |
| Desplazamiento en PC | `.duo` mide 1111 px y debería medir 832 (alto de la ventana menos la barra superior). Hay dos barras de desplazamiento (P1, medido) | La página no se desplaza: cada columna tiene la suya |

**Cambios en la Etapa 6:** corregir P1, que la cantidad de resultados se siga anunciando (`.sr-only`) y los tokens.

### S7. Caja: ficha y anotar (prioridad alta)

**Ficha (cliente anotado):**
1. `Back` "‹ Caja" (solo en el celular).
2. `.cust-top`: nombre como `<h2>`, teléfono, visitas, última visita y puntos en `--number-lg`.
3. Avisos: en pausa, o el motivo de espera entre cortes.
4. "Canjear premio": lista con `ConfirmButton`, o "Faltan N".
5. "Opciones del dueño" plegadas (solo el dueño): ajuste con motivo y baja del club.
6. Barra fija (`.actionbar`): **Corte realizado · +N pts**. Después de sumar, muestra el saldo nuevo y **Atender a otro**. Si hay que esperar, el motivo y, al dueño, **Sumar igual** con `ReasonForm`.

**Anotar (teléfono no anotado):** título "{teléfono} no está en el club", nombre, teléfono de quien lo invitó (si hay referidos), casilla de consentimiento, casilla opcional de promociones y **Anotar en el club · +N pts**.

**PC:** la columna derecha de `.duo`. La barra de acción deja de ser fija.

**Estados:** cargando, error, en pausa (botón deshabilitado y aviso), espera entre cortes, saldo insuficiente ("Faltan N" en vez de **Canjear**) y error de anotación con `role="alert"`.

**Medidas (contado en el código, después de abrir la ficha):**

| Tarea | Antes | Objetivo |
|---|---|---|
| Canjear | **Canjear** y **Confirmar**: 2 toques | Igual (RN-08) |
| Anotar | Escribir nombre, tocar la casilla y tocar **Anotar en el club**: 2 toques más lo escrito | Igual. Menos de 30 s (`docs/03`) |

**Cambios en la Etapa 6:**
- **P3:** al abrir la ficha, el foco va al `<h2>` con el nombre.
- Resaltado del saldo con `--ok-wash` después de sumar o canjear.
- `:active` en los botones y transición al armar `ConfirmButton`.
- Los tokens.
- Los 15 estilos en línea fijos pasan a clases (por ejemplo, el ancho de 130 px del campo de ajuste).

### S8. Actividad

**Orden:** `<h2>` "Actividad reciente" y los últimos 40 movimientos (`.list`): persona, motivo, hora y puntos con signo. El dueño ve **Anular** en cada uno, que abre un `ReasonForm` en el lugar.

**Estados:** cargando, vacío ("Sin movimientos"), error y movimiento anulado (tachado).

**Medidas (medido):** 3,3 pantallas de alto para el dueño y 1,9 para el barbero, a 390 × 844. La diferencia es el botón **Anular**.

**Cambios en la Etapa 6:** solo tokens y el estilo en línea de la fila. **Decisión abierta 1** (sección 4).

### S9 a S12. Mi local, ajustes, equipo y pausar

- **S9 Mi local:** `.menu` con el valor actual de cada parte: servicios y precios, premios, puntos, datos del local, equipo, tarjeta QR y pausar. Cada fila abre una pantalla corta.
- **S10 Ajustes:** un `<h2>`, los campos de `fields.tsx` y **Guardar** en la barra fija.
  - Muestra "Tenés cambios sin guardar." o el error.
  - `UnsavedGuard` pregunta antes de salir.
  - Al guardar: "Cambios guardados" y vuelta a Mi local.
- **S11 Equipo:** lista de miembros con su rol, invitaciones pendientes y formulario **Invitar**. En modo local o demostración se muestra `InviteLink`.
- **S12 Pausar:** explica qué pasa y ofrece `ConfirmButton` **Pausar la barbería** → **Sí, pausar**, o **Reactivar**. Si la pausa la puso la plataforma, solo explica.

**Cambios en la Etapa 6:** tokens, estilos en línea de `fields.tsx` y `Local.tsx`, y la animación de la hoja de `UnsavedGuard`.

### S13. Asistente de configuración

Cinco pasos: tu barbería, reglas de puntos, premios, servicios y precios, y equipo.

- "Paso N de 5", `<h2>` y la barra `.steps`, que es decorativa (`aria-hidden`).
- **Atrás** y **Siguiente**. En el último paso, **Terminar y ver la tarjeta**, debajo del formulario para invitar.
- Los premios ofrecen plantillas.

**Sin probar:** los pasos 2 a 5 (`AUDIT.md`). Se recorren completos antes de tocarlo.

**Cambios en la Etapa 6:** tokens y el estilo en línea de las acciones.

### S1, S3, S4, S5, S14, S15 y S16. Pantallas de entrada y de uso poco frecuente

| Pantalla | Contenido | Acción principal | Cambios en la Etapa 6 |
|---|---|---|---|
| S1 Inicio | Con sesión y varias barberías: lista para elegir. Sin sesión: "¿Sos cliente?" y "¿Trabajás en una barbería?" | **Acceso del equipo** | Tokens y 2 estilos en línea |
| S3 Privacidad | Texto con `<h2>` y `<h3>` | Ninguna | Tokens |
| S4 Ingreso | Email y **Entrar**. En local y demostración, la sección "Demostración" con perfiles por barbería | **Entrar** | Tokens. La demostración no existe en producción |
| S5 Invitación | Para quién es la invitación | **Aceptar invitación**, o **Entrar con otro email** | Tokens |
| S14 Tarjeta QR | Vista previa, tamaño (A5 o A6, `lib/card.ts`) y **Descargar PNG**. Al barbero le muestra un `Message` | **Descargar PNG** | Solo tokens en la pantalla. La tarjeta impresa no cambia: la opción A la conserva |
| S15 Plataforma | Lista de barberías (`.shops`) con estado y acciones: abrir como soporte, reenviar invitación, pausar, reactivar y archivar. Formulario **Crear e invitar al dueño** | **Nueva barbería** | Tokens |
| S16 Inexistente | `Message` "No encontramos esa página" | **Ir al inicio** | **P4:** el título pasa a `<h1>` |

## 4. Decisiones abiertas

No forman parte del plan hasta que las apruebes.

1. **Actividad del dueño (3,3 pantallas).** Opciones:
   - dejarla como está;
   - mostrar **Anular** solo al tocar un movimiento.

   La segunda es un cambio de estructura: se confirmaría con un boceto y la ganancia medida.
2. **Mensajes de error que no dicen qué hacer** (`UX_GUIDELINES.md`, sección 10). Propuestas, sin cambiar ninguna regla:

   | Código | Hoy | Propuesta |
   |---|---|---|
   | `INSUFFICIENT_POINTS` | "No alcanzan los puntos." | "No alcanzan los puntos para este premio." |
   | `CUSTOMER_NOT_FOUND` | "No encontramos a ese cliente." | "No encontramos a ese cliente. Puede haberse dado de baja: buscalo de nuevo en la Caja." Solo lo ve el equipo: lo lanzan las funciones del panel |
   | `REWARD_INACTIVE` | "Ese premio ya no está disponible." | "Ese premio ya no está disponible. Actualizá la pantalla para ver los premios vigentes." |

3. **Enlace para saltar al contenido.** El criterio 2.4.1 de WCAG ya se cumple con la región `<main>` y los encabezados, que los lectores de pantalla usan para saltar. Antes del contenido están la barra superior (con el menú de la cuenta) y, en PC, la navegación lateral. Recomendación: no agregarlo, y verificarlo en la prueba de teclado de la Etapa 7.
4. **Peso de la página del cliente (P5).** 162,9 kB comprimidos, porque la página viaja en el archivo principal junto con todo lo demás. Separarla en su propio archivo es un cambio técnico sin efecto visual. Se mide antes de decidir (`IMPLEMENTATION_PLAN.md`, paso 8). **Medido en la Etapa 6:** el resto de las pantallas ya se carga aparte, y separar la del cliente ahorraría menos del 1 %. Queda descartada; las alternativas que sí ahorran están en el paso 8.
