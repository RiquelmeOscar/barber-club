# Design

## Context

Depende de `add-data-model-and-access-control`. El esqueleto de `add_visit` y la lista de funciones están en `docs/02-arquitectura-y-datos.md`. Las reglas RN-04 a RN-14 están en `docs/01-producto-y-reglas.md`. Los casos REG-*, VIS-*, RED-*, REF-*, PT-* y CON-* están en `docs/06-plan-de-pruebas.md`.

## Goals / Non-Goals

**Goals:**
- Que cada operación sea atómica: o se aplican todos sus movimientos o ninguno.
- Que repetir una operación con la misma clave devuelva el mismo resultado sin duplicar.
- Que dos operaciones simultáneas sobre el mismo cliente nunca produzcan saldos incorrectos.

**Non-Goals:**
- No hay interfaz ni consulta pública en este cambio.
- No se implementa vencimiento de puntos (queda en el roadmap, mejora M7).

## Decisions

- **Funciones `security definer` con validación explícita de `auth.uid()`, pertenencia y estado de la barbería:** una sola puerta de entrada para escribir. Alternativa descartada: políticas de inserción por tabla, porque no pueden expresar reglas como el cooldown ni la acreditación de referidos.
- **Bloqueo de la fila del cliente con `for update`:** serializa operaciones concurrentes sobre un mismo cliente sin bloquear a los demás.
- **Idempotencia por `(shop_id, idempotency_key)`:** el reintento devuelve el resultado original. El movimiento de referido deriva su clave (`<clave>:ref`) para ser idempotente también.
- **Puntos por invitar en la primera visita:** evita fabricar invitados falsos. Se detecta la primera visita por `visits = 0` leído bajo bloqueo. Alternativa descartada: acreditar al anotar, por facilidad de fraude.
- **Anulación como movimiento compensatorio:** conserva el historial y respeta la inmutabilidad del libro.
- **Anonimización:** borra nombre y teléfono pero conserva los movimientos sin datos personales.

## Risks / Trade-offs

- [Cooldown que bloquea visitas legítimas, por ejemplo dos personas con el mismo teléfono] → el dueño puede forzar con motivo y queda auditado.
- [Pruebas de concurrencia inestables] → usar transacciones reales contra la base local y repetir cada prueba varias veces en CI.
- [Cambio de regla de referidos respecto del prototipo] → documentarlo en el README y en la descripción del pull request.
