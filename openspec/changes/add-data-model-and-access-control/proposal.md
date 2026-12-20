# Proposal

## Why

El sistema atiende a muchas barberías con datos personales de sus clientes. El aislamiento entre barberías y la integridad del libro de puntos tienen que estar garantizados por la base de datos, no por la interfaz. Corresponde a la Fase 1 de `docs/08-prompt-agente-de-codigo.md`.

## What Changes

- Migración inicial con las tablas de `docs/02-arquitectura-y-datos.md`: barberías, miembros, invitaciones, premios, servicios, clientes, movimientos, intentos de consulta y registro de auditoría.
- Restricciones de datos (slug, color, rangos de puntos, costos, precios, teléfono E.164).
- Trigger que mantiene el saldo del cliente a partir de los movimientos, y libro de movimientos inmutable.
- Funciones auxiliares de permisos y políticas de seguridad por fila en todas las tablas.
- Datos de prueba (`seed.sql`) con dos barberías, usuarios de cada rol y clientes ficticios.

## Capabilities

### New Capabilities
- `tenant-data-isolation`: aislamiento entre barberías, roles y acceso restringido a las tablas.
- `points-ledger`: libro de movimientos inmutable, saldo derivado y restricciones de integridad.
- `audit-log`: registro de acciones sensibles de configuración, equipo y datos personales.

### Modified Capabilities

## Impact

Base de datos completa (`supabase/migrations`, `supabase/tests`, `supabase/seed.sql`). Todo el código posterior depende de estas reglas. No hay interfaz en este cambio.
