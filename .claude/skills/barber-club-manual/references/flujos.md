# Flujos paso a paso

Los nombres en negrita son los textos exactos de la pantalla.

Índice: 1 Entrar y salir · 2 Cliente consulta · 3 Anotar · 4 Corte · 5 Canje · 6 Correcciones · 7 Ajustes · 8 Equipo e invitaciones · 9 Alta de barbería · 10 Pausa y archivo · 11 Tarjeta · 12 Turnos

## 1. Entrar y salir

Después de **Entrar** el destino depende de la persona:

1. Si quería abrir una página privada, vuelve a esa página.
2. Con una sola barbería: su panel. Administrador sin barberías: `/admin`.
3. Con varias: la última que abrió en ese celular. Si no hay, elige en `/`, en **¿A dónde vas?**; un administrador va a `/admin`.
4. Sin ninguna: `/` le explica que pida una invitación.

Con un solo destino, `/` lo abre directamente. En modo local y en la demo, `/` trae el campo del email, y `/` y `/login` muestran debajo la guía **Cómo probar la demo**: el email o los teléfonos de cada perfil, para escribirlos, y qué probar. Cada perfil tiene una franja «Demo» con el único **Cerrar sesión**, que vuelve a la guía (en el cliente, además, olvida el teléfono guardado).

Dentro del panel, tocando el nombre de la barbería se abre un menú con **Cambiar de barbería** (solo si hay otra), **Ver como cliente** y **Cerrar sesión**. El administrador ve además **Ir a la plataforma**.

**Cerrar sesión** recarga todo y lleva a `/login` sin recordar la página anterior. En una invitación, **Entrar con otro email** sí conserva la invitación.

## 2. El cliente mira sus puntos

1. Abre `/b/<slug>` con el QR.
2. Escribe su teléfono y toca **Ver mis puntos**.
3. Ve primero el saldo, el avance al próximo premio y los premios. Debajo, los últimos 6 movimientos, las reglas y los precios. El formulario desaparece.

El teléfono queda guardado en ese celular y la próxima vez consulta solo: los puntos aparecen arriba, sin formulario. **¿No sos {nombre}? Cambiar teléfono** borra el teléfono guardado y vuelve a mostrar el formulario.

Límites: 5 consultas por minuto y 20 por hora desde la misma conexión, y 10 por hora para un mismo teléfono. Después de 3 fallos seguidos pide **Soy una persona**. En las pruebas manuales es fácil llegar al límite: esperá un minuto.

## 3. Anotar a un cliente

1. **Caja** → escribir el teléfono completo. Si no está, aparece **Anotar a** ese número.
2. En el alta se completa: nombre, quién lo invitó (solo si hay puntos por referido) y permisos.
3. **Anotar en el club**. Sin la casilla de permiso no avanza.

Queda abierta la ficha del cliente nuevo, lista para sumar el corte. Si no se encuentra a quien invitó, el alta se hace igual y se avisa.

## 4. Registrar un corte

**Caja** → tocar al cliente en la lista (o filtrarla por nombre o teléfono) → **Corte realizado** → **Atender a otro**, que vuelve al buscador vacío.

En PC, desde 900 px, la lista queda a la izquierda y la ficha se abre al lado.

La ficha recuerda al cliente en el historial del navegador, no en la dirección: recargar la conserva, pero abrir `/cliente` a mano lleva a Caja.

- Si ya sumó hace poco, avisa cuánto falta. El dueño ve **Sumar igual** y escribe el motivo.
- Si es su primer corte y alguien lo invitó, esa persona suma en ese momento.
- Con 0 puntos por corte, la visita se cuenta igual, pero no hay movimiento de puntos.

## 5. Canjear un premio

**Caja** → cliente → **Canjear** → **Confirmar** antes de 4 segundos. Un doble toque rápido no confirma, a propósito. Sin saldo suficiente se ve "Faltan N".

## 6. Correcciones (solo dueño)

| Problema | Solución | Dónde |
|---|---|---|
| Se registró algo por error | **Anular**, con motivo | Actividad |
| Hay que sumar o restar puntos | **Ajustar puntos**, con motivo, hasta 500 | Caja → ficha → **Opciones del dueño** |
| El cliente pide la baja | **Dar de baja al cliente**; no tiene vuelta atrás | Caja → ficha → **Opciones del dueño** |

Anular un corte descuenta sus puntos, deja de contarlo como visita y permite registrar otro enseguida. No se puede anular si el saldo quedaría negativo, ni anular dos veces. Anular el corte no anula los puntos que ganó quien invitó: ese es otro movimiento.

## 7. Ajustes

**Mi local** muestra el valor actual de cada parte. Se toca una, se cambia y **Guardar** vuelve a la lista:

- **Servicios y precios**
- **Premios**
- **Puntos**: por corte, por amigo, al anotarse y minutos entre cortes
- **Datos del local**: nombre, frase y color

Cada pantalla guarda solo lo suyo: `save_settings` no toca las partes que no recibe. Si hay cambios sin guardar, al salir pregunta: **Seguir editando** o **Salir sin guardar**. Cambiar los puntos no modifica los movimientos anteriores. Quitar un premio lo desactiva y conserva los canjes viejos.

## 8. Equipo e invitaciones

1. **Mi local** → **Equipo** → email y rol → **Invitar**. El link aparece en pantalla, sirve una vez y vence en 7 días.
2. La persona abre el link y entra **con el mismo email**.
3. Escribe su nombre y toca **Aceptar invitación**. Entra al panel.

Invitar de nuevo al mismo email reemplaza el link anterior. El máximo es de 10 invitaciones por día y barbería.

## 9. Alta de una barbería

1. El administrador toca **Nueva barbería** (`/admin/nueva`), la completa y toca **Crear e invitar al dueño**.
2. Se crea con valores iniciales y queda **Pendiente de configuración**.
3. El dueño acepta la invitación y ve el asistente: Tu barbería, Reglas de puntos, Premios, Servicios y precios, Equipo. Cada **Siguiente** guarda.
4. **Terminar y ver la tarjeta** lo lleva a `/tarjeta/<slug>`.

Si vuelve antes de terminar, empieza en el paso 1 con lo que ya había guardado.

## 10. Pausar y archivar

- El dueño pausa y reactiva desde **Mi local** → **Pausar el club**. El administrador, desde `/admin` → **Más opciones**, con motivo. Las archivadas quedan en una lista aparte, desde donde se reactivan.
- En pausa, el cliente ve sus puntos y un aviso; las acciones de la caja quedan deshabilitadas.
- Archivada, la página pública deja de existir y no aparece en la lista del equipo.

## 11. Tarjeta QR

**Mi local** → **Tarjeta QR** (`/tarjeta/<slug>`) → tamaño A5 o A6 → **Descargar PNG**. El QR usa `VITE_APP_BASE_URL`. Con el dominio de ejemplo la pantalla avisa que no se imprima.

## 12. Turnos

1. **Preparar:** Mi local → Horarios, por persona. La duración de cada servicio está en Servicios y precios. Quien no tiene horarios no aparece para el cliente.
2. **El cliente pide:** `/b/<slug>` → **Pedir turno** → servicio, con quién, día, hora y teléfono. Tiene que estar anotado en el club. Queda "Esperando respuesta" y el lugar reservado.
3. **El dueño responde:** Turnos → **Aceptar** o **Rechazar**. Sin respuesta, vence a las 24 horas o a la hora del turno.
4. **El cliente mira la respuesta** al volver a entrar, desde el mismo celular. No se envían mensajes y no puede cancelar solo.
5. **El dueño anota** a un cliente: Turnos → **Anotar turno**. Queda confirmado. Fuera del horario pide confirmación; encima de otro turno o de un bloqueo, nunca.
6. **Bloquear horario:** por persona o todo el local, hasta 60 días. Los turnos que ya estaban se mantienen.

**Ver la agenda:** Turnos muestra todos los días desde hoy en una lista. Tocar un día de la semana de arriba lleva a él; el nombre del mes abre el mes completo, también para ver días pasados. **De quién** filtra por persona, y el barbero empieza viendo lo suyo.

Un turno no suma puntos: cuando el cliente viene, tocá el turno → **Ir a la ficha** → **Corte realizado**. Las reglas son RN-16 a RN-28 de `docs/01`.

## Si falla la conexión

Cada acción lleva una clave propia. Si se corta la red, repetir la misma acción reutiliza la clave y no duplica el movimiento. Al agregar escrituras nuevas usá `useAction` (`apps/web/src/lib/hooks.ts`), que ya lo resuelve.
