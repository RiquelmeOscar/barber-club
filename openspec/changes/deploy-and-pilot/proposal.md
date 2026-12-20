# Proposal

## Why

El sistema solo sirve si está en línea, protegido y probado con una barbería real. Hay que definir entornos, el despliegue, los respaldos, las pruebas de humo y un piloto controlado. Corresponde a la Fase 8 de `docs/08-prompt-agente-de-codigo.md`.

## What Changes

- Entornos de desarrollo local, pruebas y producción, con variables de entorno documentadas.
- Despliegue automático de pruebas y despliegue manual aprobado a producción.
- Cabeceras de seguridad, respaldos y observabilidad sin datos personales.
- Prueba de humo posterior al despliegue y plan de piloto con una barbería.

## Capabilities

### New Capabilities
- `deployment-and-operations`: entornos, despliegue, seguridad de transporte, respaldos, monitoreo y piloto.

### Modified Capabilities

## Impact

`.github/workflows`, configuración del hosting, proyecto de base de datos de producción y documentación operativa. Requiere cuentas externas y dinero eventual: el agente SHALL pedir confirmación explícita antes de crear cuentas, contratar planes, tocar producción o contactar personas reales.
