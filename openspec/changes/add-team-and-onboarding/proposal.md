# Proposal

## Why

Para que el club funcione con varias barberías, un dueño nuevo tiene que poder crear la suya sin ayuda técnica, invitar a su equipo y empezar a usarla en minutos. La plataforma también necesita una vista mínima para supervisar. Corresponde a la Fase 7 de `docs/08-prompt-agente-de-codigo.md` y a `docs/05-onboarding-duenos-y-colaboradores.md`.

## What Changes

- Asistente de alta de barbería en 5 pasos (datos, reglas, premios opcionales, servicios, tarjeta).
- Gestión de equipo: invitar por email como dueño o barbero, cambiar rol, quitar acceso.
- Panel de plataforma `/admin` con alta, pausa y vista general de barberías.
- Invitaciones con vencimiento y de un solo uso.

## Capabilities

### New Capabilities
- `team-management`: invitaciones, roles y baja de miembros del equipo de una barbería.
- `shop-onboarding`: asistente de creación de barbería con valores iniciales sensatos.
- `platform-admin`: supervisión de la plataforma por administradores.

### Modified Capabilities

## Impact

`apps/web/src/routes/Onboarding`, `Team`, `Admin`; funciones del servidor `create_shop` e invitaciones; envío de emails de invitación (el agente debe pedir confirmación antes de configurar un proveedor real de email).
