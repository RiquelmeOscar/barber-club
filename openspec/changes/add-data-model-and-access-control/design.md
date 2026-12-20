# Design

## Context

Postgres de Supabase con Auth y RLS. El esquema detallado, las políticas y las funciones están en `docs/02-arquitectura-y-datos.md`. Las reglas de negocio (RN-01 a RN-15) están en `docs/01-producto-y-reglas.md`. Los casos de prueba RLS-*, PT-06 y SEC-06 están en `docs/06-plan-de-pruebas.md`.

## Goals / Non-Goals

**Goals:**
- Que un usuario autenticado solo acceda a datos de las barberías donde es miembro.
- Que el saldo de cada cliente sea siempre igual a la suma de sus movimientos.
- Que el libro de movimientos no pueda editarse ni borrarse desde ninguna vía de la API.

**Non-Goals:**
- No se implementan las funciones de negocio (alta, visita, canje); eso es `add-points-operations`.
- No se construye interfaz.

## Decisions

- **RLS en todas las tablas y rol `anon` sin acceso directo:** la consulta pública pasa por una función de servidor con límites. Alternativa descartada: una vista pública, porque permitiría enumerar datos.
- **Libro de movimientos más saldo derivado por trigger:** el saldo se actualiza en la misma transacción que el movimiento y el `CHECK (balance >= 0)` impide saldos negativos incluso con concurrencia. Alternativa descartada: calcular el saldo al leer, por costo y por perder el bloqueo de fila.
- **Escrituras de negocio solo por funciones `security definer`:** concentran validaciones y evitan que la interfaz escriba tablas directamente.
- **Funciones auxiliares `is_member` e `is_platform_admin` con `search_path` fijo:** evitan secuestro de funciones y repiten la regla en todas las políticas.
- **`audit_log` solo escribible por funciones:** la trazabilidad no depende de que la interfaz se acuerde de registrar.

## Risks / Trade-offs

- [Una política mal escrita expone datos de otra barbería] → pruebas pgTAP con usuarios de dos barberías en cada tabla, ejecutadas en CI.
- [Políticas lentas en tablas grandes] → índices por `shop_id` y por fecha; revisar planes de ejecución en las consultas de Actividad.
- [El trigger de saldo se vuelve cuello de botella] → bloqueo por fila de cliente, no por tabla; medir en pruebas de concurrencia de `add-points-operations`.
