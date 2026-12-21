# Pautas de uso

**Etapa 4. Fecha: 21/12/2026.** Reúne en un solo lugar las reglas de uso que hoy están repartidas en `CLAUDE.md`, `docs/03`, la skill `barber-club-ux-movil` y lo medido en `AUDIT.md`. **Si este documento y la skill difieren, manda la skill**, y se corrige este documento.

## 1. Las tres preguntas

Toda pantalla responde en unos 3 segundos, sin desplazarse:

1. **¿Dónde estoy?** Qué barbería y, si importa, con qué rol.
2. **¿Qué hago acá?** Una acción principal, evidente.
3. **¿Cómo sigo o vuelvo?** Un camino claro: navegación inferior, **‹ Volver** o la acción siguiente ("Atender a otro").

Si una pantalla no responde las tres, eso se corrige antes que los colores.

## 2. Situación de uso

- **Barbero:** de pie, con una mano ocupada, mirando el celular unos segundos entre dos clientes (`barber-club-ux-movil`).
- **Cliente:** entra por el QR, con su teléfono, sin cuenta (`docs/01`).

Por eso:

- lo frecuente va en la mitad inferior, al alcance del pulgar, y lo destructivo lejos de ahí;
- nada depende de pasar el puntero por encima;
- se diseña a 360 px y se amplía con `min-width`. La PC aprovecha el ancho para leer mejor, no para sumar funciones.

## 3. Objetivos de velocidad

| Tarea | Objetivo | Cómo se protege |
|---|---|---|
| Sumar un corte | Menos de 10 segundos (`docs/03`) | Buscar, tocar al cliente y tocar **Corte realizado** en la barra fija |
| Anotar a un cliente | Menos de 30 segundos (`docs/03`) | Se escribe el teléfono una sola vez: el formulario lo trae |
| Ver los puntos (cliente que vuelve) | Sin tocar nada | El teléfono queda recordado y, con el cambio aprobado, los puntos van primero |

Cada cambio de pantalla se mide antes y después: toques, campos y pantallas de desplazamiento. Sin un número previo, "más simple" es una opinión.

## 4. Navegación

- **Cuatro destinos como máximo** en la navegación principal. Hoy hay tres: Caja, Actividad y Mi local.
- **Mostrar solo lo que el rol permite.** Una sección deshabilitada no se muestra en gris: directamente no se muestra.
- **Cada sección tiene su URL** (`panel/sections.ts`), así funcionan Atrás, recargar y compartir.
- **Lo que se usa una vez por mes va en segundo nivel:** "Mi local", el menú de la cuenta y "Opciones del dueño".
- **Rol y barbería, solo cuando ayudan.** Quien tiene una sola barbería no se entera de que existen otras.
- **En PC, mismas secciones, nombres y orden** que en el celular.

Cambiar la navegación, unir secciones o mover funciones es un **cambio de estructura**: se confirma con un boceto móvil y la ganancia en toques. Además, en el mismo cambio se actualizan `docs/03`, los specs de `openspec/changes/add-staff-panel/` y `barber-club-manual`.

## 5. Una acción principal

- Una sola `.btn` principal por pantalla. Las demás van como `.btn.ghost` o en un segundo nivel.
- La acción principal de la ficha vive en la barra fija (`.actionbar`).
- **Quitar antes de agregar:** probar en orden eliminar, unir, mover a un segundo nivel y, recién entonces, rediseñar. Una ayuda o un tutorial suele tapar un problema de estructura.

## 6. Formularios

- **Etiqueta visible siempre**, con `Field`. El ejemplo dentro del campo no reemplaza a la etiqueta.
- **El teclado correcto:** `type="tel"`, `type="email"`, `inputMode="numeric"`, `type="search"`.
- **Letra de 16 px o más** en los campos.
- **No pedir lo que el sistema ya sabe.** El teléfono buscado pasa al formulario para anotar.
- **Pedir lo mínimo:** nombre de pila y teléfono (`CLAUDE.md`, regla 7).
- **Teléfonos:** siempre normalizados con `libphonenumber-js` y mostrados con `formatPhone`.
- **Formularios largos:** si ocupan más de una pantalla, se dividen o dejan **Guardar** siempre visible. "Mi local" ya está dividido en pantallas cortas.
- **Cambios sin guardar:** `UnsavedGuard` pregunta antes de salir.
- **Con el teclado abierto,** el campo activo y su botón no quedan tapados (`scroll-padding-bottom`).
- **Validación:** el servidor manda, con esquemas `zod` compartidos. El cliente avisa antes solo para ahorrar un viaje.

## 7. Respuesta a cada acción

| Momento | Qué ve la persona |
|---|---|
| Mientras trabaja | El botón queda deshabilitado. Si hay datos viejos, se atenúan (`.stale`) |
| Salió bien | Aviso flotante con el resultado concreto: "+10 pts para Lucas", "Canjeado: Corte gratis" |
| Salió mal | Aviso o mensaje que dice qué hacer: "Revisá el número. Agregá el código de área, por ejemplo 11." |
| No se puede ahora | El motivo en el lugar de la acción: "Ya se le sumó un corte hace poco. Se puede sumar otro en 1 h 20 min." |

Cada escritura lleva una `idempotency_key` y `ConfirmButton` ignora el doble toque rápido. Repetir un toque nunca duplica un movimiento.

## 8. Pasos que protegen

No se quitan para ganar velocidad. Se hacen más cómodos:

| Paso | Regla | Cómo se resuelve |
|---|---|---|
| Permiso del cliente al anotarlo | `CONSENT_REQUIRED` | Casilla de 44 px en el formulario |
| Confirmar un canje | RN-08 | `ConfirmButton`: dos toques, sin ventana aparte |
| Motivo al anular, ajustar o forzar un corte | RN-05, RN-10, RN-11 | `ReasonForm` en el mismo lugar |
| Baja de un cliente | RN-13 | Explicación de lo que se pierde y confirmación |

**Un cambio de diseño no cambia permisos.** Mover u ocultar un botón no habilita a otro rol: el control real está en las funciones SQL.

## 9. Estados de cada pantalla

`CLAUDE.md` (regla 9) exige cargando, vacío y error en toda pantalla. "En pausa" y "Sin conexión" aplican donde la pantalla registra movimientos o depende del servidor:

| Estado | Componente | Texto: tiene que decir qué hacer |
|---|---|---|
| Cargando | `Loading` | "Cargando…" |
| Vacío | `Empty` | "Todavía no hay clientes. Para anotar al primero, escribí su teléfono completo, con código de área." |
| Error | `Failure` o `PageFailure` | El mensaje de `errors.ts` y **Reintentar** |
| En pausa | `.note` | "El club está en pausa por ahora. Tus puntos siguen guardados." |
| Sin conexión | Error `OFFLINE` | "No hay conexión. Probá de nuevo en un momento." |

## 10. Textos

- **Español rioplatense con voseo:** "Escaneá", "Pedile", "Poné".
- **Frases cortas y palabras del local:**

  | Se dice | No se dice |
  |---|---|
  | Caja | Punto de venta |
  | Sumá un corte, Corte realizado | Registrar visita |
  | Canjear, premio | Redimir, recompensa |
  | Anular | Revertir, void |
  | Anotar en el club | Dar de alta, registrar |
  | Mi local | Configuración |

- **El botón dice qué va a pasar:** "Canjear", no "Aceptar". La misma acción conserva su nombre en todo el recorrido: "Canjear" en el botón y "Canjeado" en el aviso.
- **Mayúsculas solo al principio de la oración.** Sin etiquetas en mayúsculas espaciadas.
- **Los errores no piden disculpas** y nunca son vagos. Viven en `packages/shared/src/errors.ts`.

**Para revisar en la Etapa 5:** algunos mensajes de `errors.ts` dicen qué pasó pero no qué hacer. Por ejemplo, `INSUFFICIENT_POINTS` ("No alcanzan los puntos.") y `CUSTOMER_NOT_FOUND`. Cambiar un texto no cambia una regla, pero se revisa con el responsable.

## 11. Datos

- **Puntos:** enteros, con cifras de ancho fijo y signo en los movimientos (+10, −50).
- **Precios:** pesos enteros con formato `es-AR` (RN-15).
- **Fechas y horas:** en la zona horaria de la barbería (RN-14).
- **Nombres largos:** hasta 40 letras. Se cortan de línea, nunca desbordan ni se tapan. Toda pantalla se prueba con un nombre de 40 letras.
- **Datos de usuarios:** siempre como texto.

## 12. Verificación de cada cambio

Resumen de `barber-club-ux-movil`. La lista completa está en la skill.

1. `scripts/revisar-movil.js` a 390 × 844 y 360 × 640 devuelve `ok: true`.
2. La tarea principal, repetida con cada perfil, mejora o iguala lo medido antes.
3. Tema claro y oscuro, en los cinco estados de la sección 9.
4. Nombre de barbería y de cliente de 40 letras.
5. 1280 × 800 usando solo el teclado.
6. `pnpm typecheck`, `pnpm lint` y `pnpm test`.
