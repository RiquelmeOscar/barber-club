---
name: barber-club-ux-movil
description: Diseño UX/UI de Barber Club centrado en el celular. Usalo siempre que se cree, cambie, simplifique o revise una pantalla, navegación, pestaña, menú, formulario, botón, texto o estilo en apps/web, y cuando alguien diga que algo es difícil, confuso, feo, lento o tiene demasiados accesos, roles, barberías o pestañas, aunque no mencione UX ni celular. Incluye diagnóstico actual, navegación propuesta, reglas y verificación en celular y PC. Para entender roles y flujos, usá barber-club-manual.
---

# UX de Barber Club: primero el celular

El usuario lo dejó como condición excluyente: **el diseño se centra en el celular**, porque casi siempre se va a usar ahí. En PC tiene que funcionar bien, pero nunca decide el diseño. También contó que le costó entender rápido el sistema por la cantidad de accesos, roles, tiendas y pestañas. Todo cambio debería reducir esa carga.

Pensá en la situación real: un barbero de pie, con una mano ocupada, mirando el celular unos segundos entre dos clientes.

## Las tres preguntas

Al abrir cualquier pantalla, la persona tiene que poder responder en unos 3 segundos y sin desplazarse:

1. **¿Dónde estoy?** Qué barbería y, si importa, con qué rol.
2. **¿Qué hago acá?** Una acción principal, evidente.
3. **¿Cómo sigo o vuelvo?** Un camino claro.

Si una pantalla no responde las tres, corregí eso antes que los colores o los adornos.

## Cómo trabajar

1. **Entendé el recorrido.** Leé `barber-club-manual` para saber quién usa la pantalla y qué permisos tiene.
2. **Mirá lo actual.** Abrila a 390 × 844 con cada perfil que la usa. Leé `references/diagnostico.md`.
3. **Medí antes.** Contá toques, campos y pantallas de desplazamiento de la tarea principal. Sin un número previo, "más simple" es una opinión.
4. **Quitá antes de agregar.** Probá en este orden: eliminar, unir, mover a un segundo nivel, y recién entonces rediseñar. Una ayuda o un tutorial suele tapar un problema de estructura.
5. **Cambios de estructura: confirmá primero.** Para cambiar la navegación, unir secciones o mover funciones, mostrale al usuario un boceto móvil y la ganancia en toques. Los ajustes de espacio, texto o jerarquía no lo necesitan. Punto de partida: `references/navegacion-propuesta.md`.
6. **Implementá para 360 px** y ampliá con `min-width`.
7. **Verificá** con la lista del final y mostrá capturas de antes y después.

## Reglas

### Estructura
- Una acción principal por pantalla, con `.btn` o `.btn.big`. Las demás van con `.btn.ghost` o en un segundo nivel. Dos botones naranjas compiten.
- La navegación principal tiene 4 destinos como máximo. Lo que se usa una vez por mes no ocupa el mismo lugar que lo de cada corte.
- Mostrá el rol y la barbería solo cuando ayudan. Quien tiene una sola barbería no debería enterarse de que existen otras.
- No muestres secciones deshabilitadas por el rol: no las muestres. Explicá solo lo que la persona esperaba encontrar.
- Cada sección tiene su URL, para que funcionen Atrás, recargar y compartir.

### Mano y pantalla
- Lo frecuente va en la mitad inferior, al alcance del pulgar. Lo destructivo va lejos de ahí.
- Controles de 44 px o más, con 8 px de separación. Campos con letra de 16 px o más: con menos, iOS hace zoom.
- Respetá `env(safe-area-inset-*)` en las barras fijas, y dejá espacio para que no tapen contenido ni el aviso flotante (`.toast`).
- Comprobá que el teclado abierto no tape el campo ni el botón.
- Nada puede depender de pasar el mouse por encima.
- Un formulario de más de una pantalla se divide, o deja **Guardar** siempre visible.

### Velocidad
- Objetivos de `docs/03`: sumar un corte en menos de 10 segundos y anotar a alguien en menos de 30.
- Usá el teclado correcto: `type="tel"`, `type="email"`, `inputMode="numeric"`.
- No hagas escribir de nuevo lo que el sistema ya sabe.
- Toda acción responde enseguida: botón deshabilitado mientras trabaja y un aviso con el resultado concreto ("+10 pts para Lucas").

### Textos
- Voseo rioplatense, frases cortas y palabras del local: "Sumá un corte", no "Registrar visita".
- El botón dice qué va a pasar: "Canjear", no "Aceptar".
- Un error dice qué hacer. Los textos viven en `packages/shared/src/errors.ts`.

### Aspecto
- Usá las variables de `apps/web/src/styles/tokens.css`. No escribas colores sueltos: se rompe el tema oscuro.
- `--shop` (color de la barbería) es solo decorativo. Como lo elige el dueño, no garantiza contraste en botones ni textos.
- Conservá la identidad Espejo (`design-system/IDENTIDAD_ESPEJO.md`): fondo casi negro o crema según el tema, tarjetas con luz en el borde, acento naranja y Figtree. El rojo (`--danger`) es solo para errores, restas y lo que no se deshace.
- Contraste AA en claro y oscuro. Nunca comuniques algo solo con color.

### PC
- Mismas secciones, nombres y orden que en el celular: quien aprende uno ya conoce el otro.
- Aprovechá el ancho para leer mejor (lista y ficha lado a lado, navegación lateral), no para sumar funciones.
- Todo se puede usar con teclado y con foco visible.

## Límites

- Un cambio de diseño no cambia permisos ni reglas. Mover un botón no habilita a otro rol; el control real está en las funciones SQL.
- No quites pasos que protegen: permiso del cliente al anotarlo, confirmación del canje, motivo al corregir. Hacelos más cómodos, no los saltees.
- Reutilizá `apps/web/src/components/ui.tsx` (`Field`, `ConfirmButton`, `ReasonForm`, `Empty`, `Failure`) antes de crear componentes o sumar una librería.
- Si cambia la navegación, actualizá en el mismo cambio `docs/03`, los specs de `openspec/changes/add-staff-panel/` y `barber-club-manual`.

## Verificación

Con la aplicación iniciada:

1. A **390 × 844** y **360 × 640**, ejecutá `scripts/revisar-movil.js` en la consola de cada pantalla modificada. Tiene que devolver `ok: true`.
2. Repetí la tarea principal con cada perfil afectado y compará toques y desplazamiento con lo medido antes.
3. Mirá tema claro y oscuro, y los estados cargando, vacío, error y en pausa.
4. Probá con un nombre de barbería y de cliente de 40 letras.
5. Revisá a **1280 × 800**, usando solo el teclado.
6. Corré `pnpm typecheck`, `pnpm lint` y `pnpm test`.
7. Volvé el navegador a su tamaño normal.

El script detecta problemas mecánicos. No dice si la pantalla se entiende: para eso volvé a las tres preguntas.

## Cómo informar

Mostrá capturas móviles de antes y después, una tabla corta de mediciones (toques, campos, pantallas de alto) y lo que no pudiste probar. Aclará si verificaste en un celular real o en uno simulado.
