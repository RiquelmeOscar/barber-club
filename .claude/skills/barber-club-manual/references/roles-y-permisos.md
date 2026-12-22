# Roles y permisos

El permiso real está en las funciones SQL. La interfaz solo evita ofrecer lo que va a fallar. Si cambiás un permiso, cambiá la función con una migración nueva y su prueba pgTAP, y después la pantalla.

## Quién puede hacer qué

| Acción | Función SQL | Barbero | Dueño | Admin (soporte) |
|---|---|:--:|:--:|:--:|
| Buscar clientes y ver la lista | `find_customer`, `list_customers` | Sí | Sí | No |
| Anotar un cliente | `register_customer` | Sí | Sí | No |
| Registrar un corte | `add_visit` | Sí | Sí | No |
| Forzar un corte antes de tiempo | `add_visit` con `_force` | No | Sí | No |
| Canjear un premio | `redeem_reward` | Sí | Sí | No |
| Ajustar puntos (hasta ±500, con motivo) | `adjust_points` | No | Sí | No |
| Anular un movimiento (con motivo) | `void_event` | No | Sí | No |
| Dar de baja a un cliente | `anonymize_customer` | No | Sí | No |
| Ver la agenda de turnos, con nombres | `get_agenda` | Sí | Sí | No |
| Aceptar, rechazar, anotar y cancelar turnos | `decide_appointment`, `create_appointment`, `cancel_appointment` | No | Sí | No |
| Bloquear horarios | `create_block`, `delete_block` | No | Sí | No |
| Cargar horarios de atención | `get_hours`, `save_hours` | No | Sí | Sí |
| Ver la actividad | `list_activity` | Sí | Sí | Sí, sin nombres |
| Cambiar ajustes, premios y precios | `save_settings` | No | Sí | Sí |
| Ver y gestionar el equipo | `list_team`, `invite_member`, `cancel_invite`, `set_member_role`, `remove_member` | No | Sí | Sí |
| Pausar y reactivar | `set_shop_status` | No | Sí, salvo pausa de la plataforma | Sí, con motivo al pausar |
| Archivar o recuperar una archivada | `set_shop_status` | No | No | Sí |
| Crear barberías y ver la lista completa | `create_shop`, `admin_list_shops` | No | No | Sí |
| Descargar la tarjeta QR | Solo pantalla `/tarjeta/<slug>` | No | Sí | Sí |

El cliente no tiene cuenta. Consulta por `public_lookup` y pide turno por `public_request_appointment`, que solo puede ejecutar el servidor. Los horarios libres (`get_availability`) y el estado de un pedido (`get_appointment_status`, con la clave de su celular) son públicos.

Los controles comunes son `assert_member` (equipo), `assert_member(_, true)` (dueño), `assert_manager` (dueño o administrador) y `assert_admin`.

## Qué ve cada uno en `/panel/<slug>`

La barra tiene cuatro destinos: **Caja**, **Turnos**, **Actividad** y **Mi local**. La ficha de un cliente se abre desde Caja; la configuración, Equipo, Tarjeta QR y la pausa, desde Mi local.

| Sección | Dirección después de `/panel/<slug>` | Barbero | Dueño | Soporte |
|---|---|:--:|:--:|:--:|
| Caja | (nada) | Sí | Sí | No |
| Ficha o alta de un cliente | `/cliente` | Sí | Sí | No |
| Turnos | `/turnos` | Sí, solo mirar | Sí | No |
| Anotar turno, Bloquear horario | `/turnos/nuevo`, `/turnos/bloquear` | No | Sí | No |
| Actividad | `/actividad` | Sí | Sí, con Anular | Sí, sin nombres |
| Mi local | `/local` | No | Sí | Sí |
| Servicios y precios | `/local/precios` | No | Sí | Sí |
| Horarios | `/local/horarios` | No | Sí | Sí |
| Premios | `/local/premios` | No | Sí | Sí |
| Puntos y espera entre cortes | `/local/puntos` | No | Sí | Sí |
| Datos del local | `/local/datos` | No | Sí | Sí |
| Pausar el club | `/local/pausa` | No | Sí | No: pausa desde `/admin` |
| Equipo | `/local/equipo` | No | Sí | Sí |

Si alguien abre una dirección que no le corresponde, va a su primera sección: Caja, o Actividad para soporte. La regla está en `apps/web/src/panel/sections.ts` y su prueba en `tests/sections.test.ts`.

Mientras el dueño no termina el asistente inicial, ve el asistente en lugar de las secciones.

## Casos que suelen confundir

- **Último dueño:** no se puede quitar ni pasar a barbero (`LAST_OWNER`).
- **Persona quitada del equipo:** pierde el acceso en la siguiente consulta. Sus movimientos viejos figuran como "Ex integrante".
- **Barbería ajena o inexistente:** la respuesta es la misma (`NOT_MEMBER`), para no revelar cuáles existen.
- **Pausa de la plataforma:** si pausó el administrador, el dueño no puede reactivar (`PLATFORM_HOLD`).
- **Soporte:** cada ingreso queda registrado en `audit_log`, como máximo una vez por hora.
- **Administrador que además es parte del equipo:** en esa barbería ve lo que le corresponde por su rol del equipo.
