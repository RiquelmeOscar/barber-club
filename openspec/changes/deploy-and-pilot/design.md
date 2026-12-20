# Design

## Context

La arquitectura, las variables de entorno y los requisitos de seguridad están en `docs/02-arquitectura-y-datos.md` y `docs/04-validaciones-y-seguridad.md`. El plan de pruebas de humo y piloto está en `docs/06-plan-de-pruebas.md`.

## Goals / Non-Goals

**Goals:**
- Que ningún cambio llegue a producción sin pasar todas las pruebas.
- Poder restaurar los datos ante un error.
- Detectar fallas sin registrar datos personales.

**Non-Goals:**
- No se arma infraestructura propia ni orquestación compleja.
- No se promete disponibilidad contractual en el piloto.

## Decisions

- **Hosting estático con despliegues por rama y Supabase gestionado:** menos operación para un equipo chico. Alternativa descartada: servidor propio.
- **Secretos solo en el gestor del proveedor y en variables de CI, nunca en el repositorio:** una prueba automática busca secretos en cada cambio.
- **Producción se despliega manualmente con aprobación:** evita publicar por error.
- **Migraciones aplicadas por CI y reversibles cuando sea posible:** ordena los cambios de base.
- **Monitoreo de errores con filtros que eliminan teléfonos y nombres antes de enviar:** cumple la política de privacidad.
- **Respaldos diarios con prueba de restauración mensual documentada.**

## Risks / Trade-offs

- [Costo de los servicios gestionados] → empezar en planes gratuitos y documentar los límites que activarían un plan pago.
- [Datos de prueba en producción] → los seeds de demostración solo corren fuera de producción.
- [Piloto con datos reales sin revisión legal] → los clientes del piloto firman el consentimiento y la política se revisa antes de ampliar.
