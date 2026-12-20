# Proposal

## Why

La tarjeta plastificada con el QR es el punto de entrada físico del cliente: tiene que imprimirse bien, escanearse a la primera y mostrar reglas, premios y precios de cada barbería. Corresponde a la Fase 6 de `docs/08-prompt-agente-de-codigo.md`.

## What Changes

- Generador de tarjeta en PNG en tamaños A5 y A6 a 300 dpi, con el diseño de `docs/03-ux-pantallas-y-tarjeta.md`.
- QR con el dominio configurado, que lleva a `/b/<slug>?src=qr`, con corrección de errores nivel Q.
- Ruta `/tarjeta/<slug>` con vista previa, selector de tamaño y descarga.
- Contenido dinámico: reglas activas, hasta 4 premios y hasta 4 servicios.

## Capabilities

### New Capabilities
- `printable-card`: generación de la tarjeta imprimible con QR, reglas, premios y precios de la barbería.

### Modified Capabilities

## Impact

`apps/web/src/lib/card.ts` y `apps/web/src/routes/Card`. Se porta la lógica de dibujo del prototipo (`drawCard`), reemplazando el campo manual de link por el dominio configurado.
