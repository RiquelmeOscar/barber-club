# 10. Módulo Turnos: diseño y prompt

**Estado: aprobado e implementado en local (21/12/2026).** El usuario aprobó el documento completo. **[propuesta]** marca lo que completó el agente antes de esa aprobación: son los valores más fáciles de revisar después de usarlo.

Cambios al construirlo: la consulta de horarios trae hasta 31 días de una vez y la pantalla muestra solo los días con lugar; se sumó el error `PAST_TIME` ("Esa hora ya pasó. Elegí otra."); los ejemplos están en `supabase/seed-appointments.sql`.

**Calendario y lista (24/12/2026).** El usuario pidió ver todos los turnos en una lista y aprobó la propuesta: la agenda muestra todos los días desde hoy, con la semana fija arriba, y el mismo calendario sirve para pedir y anotar turnos. Lo aprobado está en **Calendario y lista**, más abajo, y reemplaza a los bocetos donde se contradigan.

## Prompt para pegar

```text
Vas a sumar el módulo "Turnos" a Barber Club. La especificación completa es docs/10-modulo-turnos.md.
Leé antes: CLAUDE.md, las skills barber-club-manual y barber-club-ux-movil, y docs/01, 02, 03 y 04.

Cómo trabajar:
1. Seguí las etapas de docs/10 en orden. En cada una, escribí primero las pruebas y después el código.
2. Al terminar cada etapa, corré pnpm typecheck, pnpm lint y pnpm test. Desde la etapa 3, también pnpm e2e.
   No avances con pruebas en rojo.
3. No cambies reglas de negocio que no estén en docs/10. Si algo se contradice o falta, preguntá.
4. No corras pnpm db:reset ni borres la base de la demo sin permiso: puede haber datos cargados.
5. No hagas push sin permiso: cada push a main publica la demo en internet.
6. No toques la carpeta media/ ni la incluyas en commits.
7. Al final mostrá capturas a 390 px de cada pantalla nueva y decí qué no pudiste probar.

Empezá por la etapa 1.
```

## Para qué

Que el cliente vea cuándo hay lugar y pida el turno solo, y que el dueño tenga toda la agenda en un lugar en vez de repartida entre mensajes y papel.

**Fracasa si:** dos turnos se pisan, un cliente cree confirmado algo que no lo está, se ve quién ocupa un horario, o la Caja se vuelve más lenta de usar.

## Quién hace qué

| Acción | Cliente | Barbero | Dueño | Soporte |
|---|:--:|:--:|:--:|:--:|
| Ver horarios libres | Sí | Sí | Sí | Sí |
| Pedir un turno | Sí, si está anotado en el club | No | No | No |
| Ver la agenda con nombres | No | Sí, la de todo el equipo | Sí | No |
| Aceptar o rechazar un pedido | No | No | Sí | No |
| Anotar un turno a un cliente | No | No | Sí | No |
| Cancelar un turno | No | No | Sí | No |
| Bloquear horarios | No | No | Sí | No |
| Cargar horarios y duración de servicios | No | No | Sí | Sí |

## Reglas nuevas (se agregan a `docs/01`)

| ID | Regla |
|---|---|
| RN-16 | Cada barbero tiene su agenda y sus horarios. Un dueño que corta también puede tenerlos. Quien no tiene horarios cargados no aparece para el cliente |
| RN-17 | Dos turnos del mismo barbero nunca se superponen. Uno puede empezar justo cuando termina el otro |
| RN-18 | El pedido de un cliente queda **pendiente** y reserva el lugar. Vence a las 24 horas o cuando llega la hora del turno, lo que pase primero, y el lugar se libera **[propuesta]** |
| RN-19 | Solo el dueño acepta, rechaza, anota, cancela y bloquea. Lo que anota el dueño queda confirmado directamente |
| RN-20 | Solo pide turno quien ya está anotado en el club. El alta sigue siendo del equipo, con consentimiento |
| RN-21 | Un cliente puede tener hasta 2 pedidos propios abiertos (pendientes o confirmados, a futuro). Los que anota el dueño no cuentan **[propuesta]** |
| RN-22 | "Cualquiera" asigna a un barbero libre: el que tenga menos turnos ese día y, si empatan, por orden alfabético **[propuesta]** |
| RN-23 | El cliente elige desde 1 hora después de ahora y hasta 30 días, con horarios cada 30 minutos contados desde la apertura **[propuesta]** |
| RN-24 | El dueño puede anotar fuera del horario de atención, con una confirmación. Nunca encima de otro turno ni de un bloqueo **[propuesta]** |
| RN-25 | Un turno no suma puntos. Se sigue usando **Corte realizado**, con su espera de siempre |
| RN-26 | En pausa no se pide, no se acepta y no se anota. Sí se puede ver, rechazar y cancelar |
| RN-27 | Dar de baja a un cliente cancela sus turnos futuros |
| RN-28 | Quitar a alguien del equipo es inmediato. Sus turnos futuros quedan a la vista del dueño como "Ex integrante", para que los cancele y los anote con otro. Un pendiente suyo se puede rechazar, pero no aceptar (`STAFF_UNAVAILABLE`) **[propuesta]** |

Un servicio dura 30 minutos por defecto y puede ir de 5 a 240, de a 5.

### Estados

```
pedido del cliente → pendiente → confirmado → cancelado
                         ├──────→ rechazado
                         └──────→ vencido (se calcula al leer, no se guarda)
turno del dueño ───────────────→ confirmado → cancelado
```

## Fuera de esta versión

- Avisos por WhatsApp, email o notificaciones. El cliente ve la respuesta al volver a abrir la página: decirlo en pantalla.
- Que el cliente cancele solo. La página dice "Si no podés ir, avisá en el local" **[propuesta]**.
- Turnos que se repiten, mover un turno, señas, lista de espera, marcar "no vino", sincronizar con otros calendarios.
- Alta de clientes por su cuenta.

## Pantallas

### Cliente: `/b/<slug>/turno`

Los puntos siguen siendo lo primero en `/b/<slug>`. Debajo se agrega el botón **Pedir turno**, solo si hay barberos con horarios y al menos un servicio. La pantalla nueva se carga aparte, para no hacer más pesada la de puntos.

```
┌──────────────────────────┐
│ ‹ Mis puntos             │
│ Pedir turno              │
│ Servicio                 │
│ (•) Corte · 30 min $12.000│
│ ( ) Barba · 20 min  $8.000│
│ Con quién                │
│ [Cualquiera][Nico][Leo]  │
│ Día                      │
│ [Mar 22][Mié 23][Jue 24]›│
│ Horario                  │
│ [10:00] [10:30] [15:00]  │
│ Tu teléfono [11 5555 0101]│
├──────────────────────────┤
│ [ Pedir turno ]          │
└──────────────────────────┘
```

- Con un solo servicio o un solo barbero, ese paso viene elegido y no se muestra.
- El teléfono viene escrito si ese celular ya lo recuerda.
- Después de pedir: "Pedido enviado. Falta que la barbería lo acepte. Volvé a entrar para ver la respuesta."
- Los turnos pedidos **desde ese celular** (y solo esos **[propuesta]**) se ven en `/b/<slug>`, debajo de los puntos: "Esperando respuesta", "Confirmado", "No se pudo", "Venció" o "Cancelado".
- Estados: cargando, sin horarios ese día (ofrece el próximo día con lugar), horario recién ocupado (vuelve a cargar y conserva lo elegido), no anotado ("Pedile a tu barbero que te anote"), límite alcanzado, en pausa y sin conexión.

### Panel: `/panel/<slug>/turnos`

La barra queda **Caja · Turnos · Actividad · Mi local**. Para el barbero, Caja · Turnos · Actividad. Soporte no ve Turnos. El dueño ve en la pestaña la cantidad de pedidos pendientes.

```
┌──────────────────────────┐
│ Barbería A        Dueño  │
│ POR ACEPTAR (1)          │
│ Mar 22 · 15:00 · Nico    │
│ Lucas · Corte            │
│ [Rechazar]     [Aceptar] │
│ ‹   Martes 22 · Hoy    › │
│ [Todos][Nico][Leo]       │
│ 10:00 Martina            │
│       Corte · Nico       │
│ 13:00 Bloqueado · Leo    │
│ Bloquear horario         │
├──────────────────────────┤
│ [ + Anotar turno ]       │
│ Caja Turnos Activid. Local│
└──────────────────────────┘
```

- **Por aceptar** muestra los pendientes de cualquier fecha, el más próximo primero.
- El barbero abre filtrado en su agenda y puede cambiar a Todos **[propuesta]**. No ve botones de cambio.
- Tocar un turno abre su detalle, con **Ir a la ficha**, que lleva a Caja para registrar el corte. Para el dueño, también **Cancelar turno**, con confirmación.
- El teléfono del cliente viaja en el estado del historial, nunca en la dirección.
- **Anotar turno** (`/turnos/nuevo`): buscar cliente, servicio, barbero, día y hora. Ofrece los horarios libres y permite escribir otra hora, de a 5 minutos.
- **Bloquear horario** (`/turnos/bloquear`): barbero o todo el local, desde y hasta. Hasta 60 días. Si ya hay turnos ahí, se mantienen y avisa: "Hay 2 turnos en ese horario. Si no los vas a atender, cancelalos." Un pendiente que quedó debajo de un bloqueo se puede aceptar igual.
- Tocar un bloqueo permite quitarlo.
- Sin horarios cargados: explica que faltan y, al dueño, le ofrece **Cargar horarios**.

### Calendario y lista

Una pieza, `Calendar`, en la agenda, en **Anotar turno** y en `/b/<slug>/turno`.

- **Semana:** siete días que se deslizan de costado (en PC, con flechas). Un punto marca los días con turnos o, al pedir, con lugar. El nombre del mes abre el mes completo para ir más lejos.
- **Lista:** todos los días desde hoy, hasta un año adelante. Hoy aparece siempre; los días vacíos seguidos van en un solo renglón. Al mover la página, el calendario marca el día que se está viendo.
- **Ir a un día:** tocarlo mueve la lista. Un día pasado (hasta un año atrás) hace que la lista empiece ahí; **Hoy** vuelve.
- **Bloqueos de varios días:** se ven una vez, donde empiezan, y los demás días dicen "Bloqueado".
- **De quién** es una lista desplegable. El día y la persona elegidos viajan en el estado del historial, así Atrás vuelve a lo mismo.
- **Cliente:** los días sin lugar no se pueden tocar, y el botón dice lo que se pide: "Pedir sáb 26 · 11:30".
- **Descartado:** la grilla por horas con bloques de colores. En el celular corta los nombres.

### Mi local

- **Horarios** (`/local/horarios`): un barbero por vez, los 7 días, hasta 3 franjas por día. Incluye **Copiar a los demás días**. Aclara: "El nombre se va a ver en la página de turnos" **[propuesta]**. Si alguien no tiene nombre cargado, el cliente ve "Barbero" o "Barbero 2", nunca su email.
- **Servicios y precios**: se suma "Cuánto dura".

## Datos

Una migración nueva, `supabase/migrations/<fecha>_appointments.sql`. Las anteriores no se editan.

| Tabla | Columnas y límites |
|---|---|
| `services` | Se agrega `duration_minutes int not null default 30`, de 5 a 240 y múltiplo de 5 |
| `staff_hours` | `id`, `shop_id`, `user_id`, `weekday` (0 a 6, 0 = domingo), `opens time`, `closes time`, con `closes > opens`. FK compuesta a `shop_members` con `on delete cascade` |
| `agenda_blocks` | `id`, `shop_id`, `user_id` (nulo = todo el local), `starts_at`, `ends_at`, `created_by`, `created_at`. Sin motivo escrito, para no juntar datos personales. FK compuesta a `shop_members` con `on delete cascade` |
| `appointments` | `id`, `shop_id`, `customer_id`, `staff_id` (FK a `auth.users`, no a `shop_members`: tiene que sobrevivir a RN-28), `service_id` con `on delete set null`, copia de `service_name`, `price` y `duration_minutes`, `starts_at`, `ends_at`, `status` (`pending`, `confirmed`, `rejected`, `cancelled`), `expires_at` (solo pedidos), `source` (`customer`, `staff`), `request_hash`, `created_by`, `decided_by`, `decided_at`, `created_at` |
| `booking_attempts` | Igual que `lookup_attempts`, para los límites del pedido |

- La copia del servicio hace falta porque Guardar precios **borra** los servicios quitados.
- Índices: `(shop_id, staff_id, starts_at)`, `(customer_id, starts_at)` y único `(shop_id, request_hash)`.
- RLS activo en todas, sin políticas y sin permisos de tabla: solo se accede por funciones.
- **Ocupa lugar** lo confirmado y lo pendiente con `expires_at > now()`. Escribir esa condición una sola vez.

## Funciones

| Función | Quién la ejecuta | Qué hace |
|---|---|---|
| `free_slots(...)` | Interna | Única fuente de horarios libres. La usan la consulta y la validación del pedido |
| `get_availability(_slug, _service, _staff, _from, _days)` | `anon`, `authenticated` | Horarios libres, hasta 31 días por llamada. Nunca dice por qué falta uno. En pausa, vacío |
| `public_request_appointment(...)` | Solo el servidor | Valida límites, cliente, servicio y horario, y crea el pendiente |
| `get_appointment_status(_slug, _key)` | `anon`, `authenticated` | Estado, fecha, servicio y barbero de un pedido. Sin nombre ni teléfono del cliente |
| `get_agenda(_shop, _date, _days)` | Equipo | Turnos y bloqueos desde un día (hoy si falta), de 1 a 800 días, equipo con horarios y pendientes |
| `create_appointment(...)` | Dueño | Crea uno confirmado. Fuera de horario exige `_outside_hours` |
| `decide_appointment(_shop, _appointment, _accept, _key)` | Dueño | Acepta o rechaza un pendiente vigente |
| `cancel_appointment(_shop, _appointment, _key)` | Dueño | Cancela uno confirmado que todavía no terminó |
| `create_block`, `delete_block` | Dueño | El `id` del bloqueo es la clave de idempotencia |
| `get_hours(_shop)`, `save_hours(_shop, _user, _hours)` | Dueño y soporte | Lee, y reemplaza la semana completa de una persona |

Se modifican:

- `save_settings`: partir de la versión de la migración `…000004`, no de la primera, o se pierde el guardado por partes. Acepta `duration_minutes`; si no viene, conserva el valor guardado. En `zod` va `.optional()`, nunca `.default(30)`, que lo pisaría.
- `get_public_shop`: suma `id` y `duration_minutes` de cada servicio, y `staff` con `id` y nombre de quienes tienen horarios. La prueba `003-team-lookup-admin.sql` compara sus claves: actualizarla.
- `get_panel`: suma `duration_minutes` y, solo para el dueño, `pending_appointments`. El panel ya se actualiza cada 15 segundos: el contador no necesita otra consulta.
- `anonymize_customer`: cancela los turnos futuros.

### Trampas conocidas

1. **Permisos:** el `revoke` general de la segunda migración no alcanza a funciones ni tablas nuevas. Cada función nueva necesita `revoke ... from public, anon, authenticated` y después su permiso puntual. También las internas.
2. **Superposición:** todas las escrituras de la agenda, incluidos horarios, bloqueos y bajas de clientes, toman primero el mismo bloqueo por barbería (`pg_advisory_xact_lock`). El orden es siempre: clave de idempotencia, agenda, cliente, turno. La base local atiende de a un pedido, así que la concurrencia real **no queda probada**: informarlo.
3. **Idempotencia del equipo:** crear, decidir y cancelar usan `replay` y `record_op`. Ampliar el `CHECK` de `operations.kind` y comprobar que la clave repetida sea del mismo turno.
4. **Idempotencia del cliente:** el celular genera un UUID, lo guarda **antes** de enviar y lo reutiliza si se corta la conexión. La base guarda solo su hash. Ese UUID también es la llave para ver el estado: con el teléfono solo no alcanza, porque cualquiera que lo sepa vería dónde va a estar esa persona.
5. **Límites del pedido:** contador aparte del de puntos, porque el wifi del local se comparte. Por hora: 10 pedidos por IP y 5 por teléfono. Un teléfono no anotado cuenta como falla, también en `lookup_attempts`, para que no sirva para averiguar quién está en el club. Con 3 fallas seguidas pide la misma verificación humana. Repetir una clave ya aceptada no consume límite.
6. **Hora:** el día y la semana se calculan en la zona de la barbería (RN-14), nunca en la del celular.
7. **Handler compartido:** la ruta `/api/functions/request-appointment` va en `apps/local-api/src/handler.ts`, que también usa la demo. Sin imports de Node.
8. **Esquemas:** pedido y respuesta con `zod` en `packages/shared`. La respuesta pública es estricta, como la de consulta de puntos.
9. **Cambiar teléfono** y salir de la demo también olvidan los pedidos guardados en ese celular.
10. **Rechazos del pedido público:** `public_request_appointment` devuelve un `status` (no anotado, ocupado, límite, pausa, verificación), igual que `public_lookup`. Un `raise exception` revertiría el registro del intento y los límites nunca contarían.
11. **No revelar quién está en el club:** registrar el intento en todos los resultados, con `ok` = el cliente existe, y controlar los límites antes de responder cualquier cosa sobre el teléfono. Usar el mismo tiempo mínimo de respuesta que la consulta de puntos. Una clave repetida se resuelve antes de los límites, solo si coinciden cliente, servicio y horario.
12. **Asistente inicial:** `Setup.tsx` usa los mismos campos de precios (`ServicesFields`), así que también va a mostrar la duración. Revisar ese paso en el celular.
13. **Fechas en las pruebas:** calcularlas desde el próximo lunes, nunca con días fijos ni "mañana", que puede ser domingo.

Errores nuevos en `packages/shared/src/errors.ts`:

| Código | Texto |
|---|---|
| `SLOT_TAKEN` | Ese horario se acaba de ocupar. Elegí otro. |
| `OUTSIDE_HOURS` | Ese horario está fuera de la atención. |
| `APPOINTMENT_LIMIT` | Ya tenés 2 turnos pedidos. Para otro, hablá con la barbería. |
| `APPOINTMENT_CLOSED` | Ese turno ya venció o ya se respondió. |
| `STAFF_UNAVAILABLE` | Esa persona ya no toma turnos. |

## Datos de ejemplo

Horarios de lunes a sábado para el dueño y el barbero de `barberia-a`, un pedido pendiente de Lucas y un turno confirmado de Martina en el próximo día de atención. `barberia-b` queda sin horarios, para ver el estado vacío.

El seed actual ya figura como aplicado en las bases existentes y no se repite. Poner los ejemplos en un archivo aparte, que `migrate.ts` aplique una sola vez. `SqlSources` se arma en `db.ts` y en `demo-worker.ts`: cambiar los dos. Insertar con `select` desde filas existentes y no pisar nada: en una base usada pueden faltar clientes, servicios o el barbero, y un error ahí impediría iniciar la aplicación. Así aparecen en la base local y en la demo **sin borrar nada**.

## Etapas

| # | Qué | Está lista cuando |
|---|---|---|
| 1 | Migración, funciones, ejemplos y pgTAP | Pasan las pruebas TUR de base |
| 2 | Esquemas, errores y ruta del pedido | Pasan las pruebas de API: límites, clave repetida y respuesta estricta |
| 3 | Mi local: Horarios y duración | El dueño carga una semana desde el celular y se conserva al recargar |
| 4 | Panel: Turnos | El dueño acepta, rechaza, anota, cancela y bloquea; el barbero solo mira |
| 5 | Cliente: pedir y ver el estado | El recorrido completo funciona entre dos pestañas |
| 6 | Guía de la demo, documentación y revisión final | Todo lo de abajo, en verde |

### Pruebas mínimas

| ID | Comprobar |
|---|---|
| TUR-01 | Dos turnos del mismo barbero no se pisan, ni parcialmente. Pegados, sí se puede |
| TUR-02 | A la misma hora con dos barberos entran dos turnos |
| TUR-03 | Un pendiente reserva; vencido o rechazado, libera |
| TUR-04 | "Cualquiera" elige a alguien libre y falla si no queda nadie |
| TUR-05 | El servicio tiene que entrar completo antes del cierre, de un bloqueo o de otro turno |
| TUR-06 | Barbero, soporte, otra barbería y `anon` no pueden aceptar, anotar, cancelar ni bloquear |
| TUR-07 | `anon` y `authenticated` no leen ninguna tabla nueva ni ejecutan funciones internas |
| TUR-08 | La disponibilidad y el estado no incluyen nombre ni teléfono de clientes |
| TUR-09 | Repetir la clave no duplica; usarla para otro turno falla |
| TUR-10 | Se respetan los 2 pedidos abiertos y los límites por IP y por teléfono. Un pedido rechazado también deja registrado el intento |
| TUR-11 | Pausa, baja del cliente, baja del barbero y borrado del servicio hacen lo que dicen las reglas. Un pendiente de un ex integrante se rechaza pero no se acepta |
| TUR-12 | Un turno cerca de la medianoche cae en el día correcto de la barbería |
| TUR-13 | Un turno no cambia puntos, visitas ni la espera entre cortes |
| TUR-14 | Guardar precios sin duración no la pisa, ni desde SQL ni pasando por `zod` |
| TUR-15 | e2e: Lucas pide, el dueño acepta y Lucas ve "Confirmado" |
| TUR-16 | e2e: doble toque en Pedir y en Aceptar deja un solo turno |
| TUR-17 | Los ejemplos se aplican sin error en una base usada, sin Lucas, sin barbero o con horarios ya cargados |
| TUR-18 | La agenda de varios días incluye el último hasta la medianoche y nada más, rechaza rangos inválidos y sigue cerrada para quien no es del equipo |

### Revisión final

- Lista de verificación de `barber-club-ux-movil`, con la barra de 4 pestañas a 360 px, axe, tema oscuro y nombres de 40 letras.
- Medir el peso de `/b/<slug>` antes y después: no debería crecer de forma apreciable.
- Metas: el cliente pide en 5 toques o menos si el celular ya recuerda su teléfono; el dueño acepta en 2 desde Caja.
- Actualizar en el mismo cambio: `docs/00` a `04`, `06` y `07` (M16), la página de privacidad, los specs de `add-staff-panel`, las dos skills del proyecto, `demo-guide.ts` y sus pruebas.
