# Proposal

## Why

Es la pantalla que abre el QR de la tarjeta: tiene que cargar rápido en cualquier celular, explicarse sola y funcionar con una mano. También tiene que informar claramente qué datos se guardan. Corresponde a la Fase 4 de `docs/08-prompt-agente-de-codigo.md`.

## What Changes

- Ruta pública `/b/<slug>` con encabezado de la barbería, formulario de teléfono y resultado de puntos.
- Estados explícitos: cargando, no anotado, límite de intentos, barbería pausada, sin conexión y error.
- Teléfono recordado solo en el dispositivo del cliente.
- Página `/privacidad` enlazada desde la vista, y política de no registrar datos personales en logs.
- Tema claro y oscuro, accesibilidad AA y rendimiento móvil.

## Capabilities

### New Capabilities
- `customer-points-view`: pantalla pública del cliente con sus puntos, premios, movimientos, reglas y precios.
- `privacy-and-consent`: información de privacidad visible para el cliente y reglas de tratamiento de datos en el producto.

### Modified Capabilities

## Impact

`apps/web/src/routes/Customer`, `Privacy`, estilos y tokens de `docs/03-ux-pantallas-y-tarjeta.md`. Depende de `add-public-points-lookup`. El texto de la política debe revisarlo un profesional antes de salir del piloto.
