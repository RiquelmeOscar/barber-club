# Proposal

## Why

El equipo de la barbería necesita una herramienta rápida para el día a día: buscar a un cliente, anotarlo, sumar un corte o canjear un premio en segundos, y el dueño necesita configurar su club. Corresponde a la Fase 5 de `docs/08-prompt-agente-de-codigo.md`.

## What Changes

- Inicio de sesión por email con link mágico para el equipo y rutas protegidas.
- Panel `/panel/<slug>` con las secciones Caja (con la lista de clientes y la ficha), Turnos (ver `docs/10-modulo-turnos.md`), Actividad y Mi local (solo dueño; incluye la configuración por partes y Equipo), cada una con su dirección.
- Cada acción de escritura genera una clave de idempotencia por intento y bloquea los botones mientras se procesa.
- Canje con doble paso de confirmación.
- Ajustes de nombre, frase, color, reglas, cooldown, premios, servicios, pausa y archivado.

## Capabilities

### New Capabilities
- `staff-authentication`: acceso del equipo por email y protección de las rutas del panel.
- `staff-cashier`: caja, lista de clientes y actividad con las operaciones de puntos.
- `shop-settings`: configuración de reglas, premios, servicios, apariencia y estado de la barbería.

### Modified Capabilities

## Impact

`apps/web/src/routes/Panel`, `Login`, cliente de Supabase y esquemas `zod` compartidos. Consume las funciones de `add-points-operations`. Los permisos siguen definidos en la base; la interfaz solo oculta lo que el usuario no puede usar.
