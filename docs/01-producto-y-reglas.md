# 01. Producto y reglas de negocio

## Objetivo

Que cualquier barbería pueda tener un club de puntos simple, sin instalar nada:

- el cliente suma puntos por cada corte y por cada amigo que trae;
- al llegar a un total moderado gana un premio (corte gratis, descuento u otro);
- **cada barbería decide si ofrece premios y cuáles**;
- todo se ve desde el celular, entrando con el teléfono, escaneando un QR que está en una tarjeta plastificada dentro del local.

## Roles

| Rol | Quién es | Qué hace |
|---|---|---|
| Cliente | Persona anotada en el club | Consulta sus puntos y premios con su teléfono. No tiene cuenta ni contraseña |
| Barbero | Empleado con cuenta | Busca clientes, los anota, suma cortes, canjea premios |
| Dueño | Responsable de la barbería, con cuenta | Todo lo del barbero, más ajustes, anulaciones, equipo, reglas, premios, precios y tarjeta |
| Admin de plataforma | Vos (operador de Barber Club) | Crea barberías, invita al primer dueño, ve todas las barberías, pausa o archiva |

## Flujos principales

### F1. Cliente consulta sus puntos
1. Escanea el QR de la tarjeta, que abre `/b/<slug>`.
2. Escribe su teléfono y toca **Ver mis puntos**.
3. Ve: puntos, barra hacia el próximo premio, lista de premios con estado (Disponible / Faltan N), últimos movimientos, cómo sumar y precios.
4. Si no está anotado: "Pedile a tu barbero que te anote".
5. El teléfono queda recordado en el celular para la próxima vez.

### F2. Barbero anota a un cliente nuevo
1. Caja → escribe el teléfono completo → **Anotar a** ese número.
2. Pide nombre, confirma el consentimiento y, si la barbería tiene referidos activos, un teléfono opcional de quien lo invitó.
3. **Anotar en el club** (más puntos de bienvenida si están configurados).

### F3. Barbero registra un corte
1. Caja → busca al cliente → **Corte realizado · +N pts**.
2. El sistema impide dos cortes seguidos dentro del cooldown (ver RN-05).
3. Si era la primera visita del cliente y alguien lo invitó, el invitador recibe sus puntos (RN-07).

### F4. Canje de un premio
1. Caja → cliente → premio con saldo suficiente → **Canjear** → **Confirmar** (doble paso).
2. Se resta el costo. El premio se entrega en el momento.

### F5. Dueño configura la barbería
Mi local, en pantallas separadas: nombre, frase, color, puntos por corte, por invitado y de bienvenida, cooldown, premios (opcionales), servicios y precios, link para el QR.

### F6. Dueño gestiona el equipo
Invita barberos (u otros dueños) por email, y puede quitarlos. Detalle en `05`.

### F7. Admin de plataforma da de alta una barbería
Crea la barbería, invita al primer dueño y verifica que complete el asistente. Detalle en `05`.

### F8. Cliente pide un turno
1. En `/b/<slug>` toca **Pedir turno**, elige servicio, barbero (o cualquiera), día y hora, y confirma con su teléfono.
2. El pedido queda **pendiente** hasta que el dueño lo acepta en Turnos.
3. El cliente ve la respuesta al volver a entrar desde el mismo celular.

## Reglas de negocio

| ID | Regla |
|---|---|
| RN-01 | Los puntos son enteros. El saldo nunca es negativo |
| RN-02 | La fuente de verdad es el libro de movimientos (`point_events`). El saldo del cliente es una cifra derivada que se mantiene por trigger |
| RN-03 | Los movimientos no se editan ni se borran. Un error se corrige con un movimiento de anulación (`void`) que apunta al original |
| RN-04 | Un cliente es único por barbería y teléfono. La misma persona puede estar en varias barberías con saldos independientes |
| RN-05 | Cooldown de visitas: no se acepta otra visita del mismo cliente dentro de `visit_cooldown_minutes` (default 120). Un dueño puede forzarla con motivo |
| RN-06 | Cada operación de escritura lleva una `idempotency_key`. Repetir la misma clave no duplica el movimiento (doble toque, reintento de red) |
| RN-07 | Puntos por invitar: se acreditan **una sola vez por invitado**, cuando este hace su **primera visita**. No hay autoinvitación. El invitador debe existir en esa barbería |
| RN-08 | Canje: solo con saldo suficiente, solo premios activos, y con confirmación explícita del barbero |
| RN-09 | Los premios son opcionales. Sin premios activos, el cliente ve sus puntos y la barbería puede canjear por ajuste manual (si lo decide) |
| RN-10 | Ajuste manual: solo dueño, con motivo obligatorio y tope por operación (±500 por defecto) |
| RN-11 | Anular un movimiento: solo dueño, con motivo. Si dejaría el saldo negativo, se rechaza con un mensaje claro |
| RN-12 | Barbería pausada: el cliente puede consultar, pero no se registran movimientos |
| RN-13 | Baja de cliente: el dueño puede anonimizar (borrar nombre y teléfono, conservar movimientos sin datos personales) |
| RN-14 | Los días y horas se calculan en la zona horaria de la barbería (default `America/Argentina/Buenos_Aires`) |
| RN-15 | Los precios son pesos enteros (ARS). Se muestran con formato `es-AR` |

### Turnos (detalle en `10`)

| ID | Regla |
|---|---|
| RN-16 | Cada barbero tiene su agenda y sus horarios. Un dueño que corta también puede tenerlos. Quien no tiene horarios cargados no aparece para el cliente |
| RN-17 | Dos turnos del mismo barbero nunca se superponen. Uno puede empezar justo cuando termina el otro |
| RN-18 | El pedido de un cliente queda **pendiente** y reserva el lugar. Vence a las 24 horas o cuando llega la hora del turno, lo que pase primero, y el lugar se libera |
| RN-19 | Solo el dueño acepta, rechaza, anota, cancela y bloquea. Lo que anota el dueño queda confirmado directamente |
| RN-20 | Solo pide turno quien ya está anotado en el club. El alta sigue siendo del equipo, con consentimiento |
| RN-21 | Un cliente puede tener hasta 2 pedidos propios abiertos (pendientes o confirmados, a futuro). Los que anota el dueño no cuentan |
| RN-22 | "Cualquiera" asigna a un barbero libre: el que tenga menos turnos ese día y, si empatan, por orden alfabético |
| RN-23 | El cliente elige desde 1 hora después de ahora y hasta 30 días, con horarios cada 30 minutos contados desde la apertura |
| RN-24 | El dueño puede anotar fuera del horario de atención, con una confirmación. Nunca encima de otro turno ni de un bloqueo |
| RN-25 | Un turno no suma puntos. Se sigue usando **Corte realizado**, con su espera de siempre |
| RN-26 | En pausa no se pide, no se acepta y no se anota. Sí se puede ver, rechazar y cancelar |
| RN-27 | Dar de baja a un cliente cancela sus turnos futuros |
| RN-28 | Quitar a alguien del equipo es inmediato. Sus turnos futuros quedan a la vista del dueño como "Ex integrante", para que los cancele y los anote con otro. Un pendiente suyo se puede rechazar, pero no aceptar (`STAFF_UNAVAILABLE`) |

## Configuración por barbería (valores por defecto)

| Campo | Default | Límites |
|---|---|---|
| Puntos por corte | 10 | 0 a 1000 |
| Puntos por invitado | 5 | 0 a 1000 (0 desactiva referidos) |
| Puntos de bienvenida | 0 | 0 a 1000 |
| Cooldown de visita (min) | 120 | 0 a 1440 |
| Premios | 50 pts: 10% de descuento · 100 pts: Corte gratis (ejemplos editables) | 0 a 20 activos |
| Servicios | Corte, Corte + barba, Barba (ejemplos editables) | 0 a 30 |

## Prototipo vs. producción

| Tema | Prototipo (Claude) | Producción |
|---|---|---|
| Acceso del cliente | Requiere sesión de Claude | Público, sin cuenta |
| Identidad del cliente | Hash de shop + últimos 10 dígitos | Teléfono en E.164 validado, guardado en base con acceso restringido |
| Roles | Nivel de acceso del artifact (Editor / Colaborador) | Roles propios por barbería (dueño / barbero) |
| Escrituras | Varias llamadas sueltas, sin transacción | Funciones transaccionales en la base |
| Doble toque | Bloqueo solo en el navegador | `idempotency_key` en la base |
| Cooldown de visitas | No existe | RN-05 |
| Referidos | Se acreditan al anotar | Se acreditan en la primera visita (RN-07) |
| Anulaciones y bajas | No existen | RN-11 y RN-13 |
| Consentimiento | No se registra | Se registra fecha y alcance |
| Privacidad de la consulta | Cualquiera con el link lee los puntos de un hash | Consulta por servidor con límite de intentos |
| QR | Se arma pegando el link manualmente | Se arma solo con el dominio configurado |

## Alcance

### MVP (lo que se construye primero)
Todas las reglas RN-01 a RN-15, los 7 flujos, la tarjeta A5 y A6 en PNG, login por email para equipo, invitaciones, y las pruebas de `06`.

### Después (ver `07`)
PIN del cliente, avisos por WhatsApp, vencimiento de puntos, tarjeta en PDF, multi-sucursal, reportes, exportar CSV, modo sin conexión, niveles, bonus de cumpleaños.
