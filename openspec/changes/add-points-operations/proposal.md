# Proposal

## Why

Con el modelo de datos y los permisos listos, faltan las operaciones que mueven puntos: anotar clientes, registrar cortes, acreditar invitados, canjear premios y corregir errores. Tienen que ser transaccionales, idempotentes y seguras ante concurrencia. Corresponde a la Fase 2 de `docs/08-prompt-agente-de-codigo.md`.

## What Changes

- Funciones del servidor: alta de cliente, registro de visita, canje, ajuste manual, anulación de movimiento y anonimización de cliente.
- Cooldown entre visitas, clave de idempotencia en cada escritura y códigos de error estables.
- Acreditación de puntos por invitar en la primera visita del invitado (cambia respecto del prototipo, que acreditaba al anotar).
- Registro de consentimiento al anotar a un cliente.
- Escritura en el log de auditoría para ajustes, anulaciones y anonimizaciones.

## Capabilities

### New Capabilities
- `customer-registration`: alta de clientes con consentimiento, teléfono único y puntos de bienvenida.
- `visit-registration`: registro de cortes con cooldown, idempotencia y regla de puntos por barbería.
- `referral-points`: puntos por invitar, acreditados una sola vez en la primera visita del invitado.
- `reward-redemption`: canje de premios con validación de saldo y seguridad ante concurrencia.
- `points-corrections`: ajustes manuales, anulaciones y anonimización de clientes.

### Modified Capabilities

## Impact

`supabase/migrations`, `supabase/tests` y los esquemas `zod` compartidos. Los códigos de error (`NOT_MEMBER`, `NOT_OWNER`, `SHOP_PAUSED`, `CUSTOMER_NOT_FOUND`, `DUPLICATE_PHONE`, `INVALID_PHONE`, `COOLDOWN`, `INSUFFICIENT_POINTS`, `REWARD_INACTIVE`, `ADJUST_LIMIT`, `NOTE_REQUIRED`) pasan a ser contrato con la interfaz.
