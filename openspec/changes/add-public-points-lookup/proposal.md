# Proposal

## Why

El cliente tiene que poder ver sus puntos sin cuenta ni contraseña, pero eso no puede convertirse en una forma de averiguar quién es cliente de una barbería ni de recorrer teléfonos. Hace falta una consulta pública mínima, con límites de uso, y una normalización de teléfonos argentinos consistente en todo el sistema. Corresponde a la Fase 3 de `docs/08-prompt-agente-de-codigo.md`.

## What Changes

- Edge Function `public-lookup` que devuelve solo nombre de pila, puntos, premios y últimos movimientos.
- Límites de intentos por IP y por teléfono, y verificación Turnstile tras fallos repetidos.
- Registro de intentos con hashes, con purga a los 30 días.
- Librería compartida de normalización de teléfonos (E.164) con `libphonenumber-js`.
- Función `get_public_shop(slug)` con los datos públicos de una barbería.

## Capabilities

### New Capabilities
- `public-points-lookup`: consulta pública de puntos con respuesta mínima y protección contra abuso.
- `phone-normalization`: normalización y validación de teléfonos argentinos e internacionales.

### Modified Capabilities

## Impact

`supabase/functions/public-lookup`, `apps/web/src/lib/phone.ts` y su copia compartida con las funciones, tabla `lookup_attempts`. Requiere decidir D7 (PIN o solo teléfono) y las claves de Turnstile, que se piden al usuario antes del despliegue.

