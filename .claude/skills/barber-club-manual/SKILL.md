---
name: barber-club-manual
description: Manual de uso de Barber Club. Explica qué hace el sistema, los perfiles (cliente, barbero, dueño, administrador, soporte), qué puede hacer cada uno, los flujos paso a paso y cómo iniciar y probar la versión local. Usalo siempre que haya que entender, explicar, probar o modificar un flujo, un permiso, un rol, una barbería, puntos, canjes, invitaciones o estados, y antes de tocar código del panel, la caja o la base de datos, aunque nadie pida "el manual". Para cambiar diseño o navegación, usá también barber-club-ux-movil.
---

# Manual de Barber Club

Club de puntos para barberías. El cliente suma por cada corte y por cada amigo que trae, y cambia puntos por premios. Cada barbería tiene sus reglas, premios, precios, equipo y clientes: no se comparten entre barberías.

Este manual describe **lo que hace el código hoy**. `docs/` describe lo que se planeó, y difieren en algunos puntos: ver `references/diferencias-con-docs.md`.

## Perfiles en una mirada

| Perfil | Entra por | Para qué | Tiene cuenta |
|---|---|---|---|
| Cliente | `/b/<slug>` (QR del local) | Ver sus puntos con su teléfono | No |
| Barbero | `/login` → `/panel/<slug>` | Anotar clientes, sumar cortes, canjear | Sí |
| Dueño | `/login` → `/panel/<slug>` | Lo del barbero, más corregir, configurar e invitar | Sí |
| Administrador | `/login` → `/admin` | Crear, pausar y archivar barberías | Sí |
| Soporte | `/admin` → Abrir como soporte | El administrador dentro de una barbería, sin ver datos de clientes | Es el administrador |

El rol se asigna **por barbería** (`shop_members`): una persona puede ser dueña en una y barbera en otra. "Soporte" no es un rol guardado; es lo que ve un administrador que abre una barbería donde no es parte del equipo.

## Conceptos que hay que tener claros

- **Saldo y movimientos:** la verdad son los movimientos (`point_events`), que nunca se editan ni se borran. Un error se corrige con una anulación.
- **Espera entre cortes:** un cliente no puede sumar dos cortes seguidos (120 minutos por defecto). Solo el dueño puede forzarlo, con motivo.
- **Referido:** quien invitó suma cuando su amigo se corta **por primera vez**, no al anotarlo.
- **Turno:** cada barbero tiene su agenda. El cliente pide, el dueño acepta y el barbero mira. No suma puntos por sí solo.
- **Pausa:** los clientes siguen viendo sus puntos, pero nadie registra movimientos.
- **Teléfono:** identifica al cliente dentro de una barbería. Siempre se normaliza antes de buscar o guardar.

## Qué leer según la tarea

| Necesitás | Archivo |
|---|---|
| Saber quién puede hacer algo, o cambiar un permiso | `references/roles-y-permisos.md` |
| Explicar, probar o modificar un recorrido | `references/flujos.md` |
| Saber por qué el código no coincide con `docs/` | `references/diferencias-con-docs.md` |
| Textos de error y sus códigos | `packages/shared/src/errors.ts` en la raíz del repo |
| Reglas de negocio numeradas (RN-xx) | `docs/01-producto-y-reglas.md` en la raíz del repo |

## Usar la versión local

1. Ejecutá `iniciar.cmd`, o `pnpm dev`. En esta computadora Node está fuera del PATH: `$env:Path = "D:\tools\node;$env:Path"`.
2. Abrí `http://127.0.0.1:5173`. La API escucha en el puerto 8787.
3. En `/` está la guía **Cómo probar la demo**: escribí en Entrar el email del perfil (no hay contraseña). Para cambiar de perfil, **Cerrar sesión** en la franja «Demo» de arriba. El código de la guía está en `apps/web/src/lib/demo-guide.ts` y `components/DemoGuide.tsx`.

| Usuario | Perfil |
|---|---|
| `owner-a@example.test`, `barber-a@example.test` | Dueño y barbero de `barberia-a` |
| `owner-b@example.test`, `barber-b@example.test` | Dueño y barbero de `barberia-b` (sin premios ni referidos) |
| `platform-admin@example.test` | Administrador |
| `outsider@example.test` | Cuenta sin ninguna barbería |

Clientes de ejemplo en `barberia-a`: Lucas `11 5555-0101` (45 puntos), Martina `11 5555-0102` (50), Joaquín `11 5555-0103` (120). Lucas también está en `barberia-b` con 90: sirve para comprobar que los saldos no se mezclan.

Para probar sin sorpresas:

- La sesión es **por pestaña**: para ver dos perfiles a la vez, abrí dos pestañas.
- `barberia-a` tiene horarios, un pedido de Lucas y un turno de Martina en el próximo día hábil. `barberia-b` no tiene horarios.
- `pnpm db:reset` borra los datos locales y vuelve a los de ejemplo. Pedí permiso antes, porque puede haber datos cargados por el usuario, y detené la aplicación primero.
- `pnpm test` usa una base en memoria: no toca los datos locales.
- No se envía ningún email. El link de invitación aparece en pantalla.

## Dónde está cada cosa

| Parte | Ubicación |
|---|---|
| Rutas | `apps/web/src/main.tsx` |
| Secciones del panel, sus direcciones y quién las ve | `apps/web/src/panel/sections.ts` |
| Encabezado y barra del panel | `apps/web/src/components/TopBar.tsx`, `apps/web/src/panel/Shell.tsx` |
| A dónde va cada persona al entrar | `apps/web/src/lib/entry.ts` |
| Caja, clientes, actividad, mi local, ajustes, equipo, asistente | `apps/web/src/panel/` |
| Único punto de acceso al servidor | `apps/web/src/lib/backend.ts` |
| Reglas y permisos reales | `supabase/migrations/*_functions.sql` |
| Validaciones compartidas | `packages/shared/src/` |

## Al explicar o cambiar algo

- Usá las palabras que ve la gente: Caja, Corte realizado, Canjear, Anular, premio. No digas "redeem" ni "void" a un usuario.
- Antes de afirmar que un perfil puede hacer algo, comprobalo en la función SQL. Que un botón esté oculto no es un permiso.
- Cambiar una regla de negocio de `docs/01` requiere confirmación del usuario.
- Si tu cambio modifica un flujo o un permiso, actualizá este manual en el mismo cambio. Un manual viejo confunde más que no tenerlo.
