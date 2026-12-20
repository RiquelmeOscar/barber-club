# Design

## Context

Los roles (dueño, barbero, administrador de plataforma) y las reglas de aislamiento vienen de `add-data-model-and-access-control`. El flujo de alta y de colaboradores está en `docs/05-onboarding-duenos-y-colaboradores.md`.

## Goals / Non-Goals

**Goals:**
- Un dueño sin conocimientos técnicos crea su barbería y descarga la tarjeta en menos de 10 minutos.
- Que nadie pueda unirse a una barbería sin una invitación válida.
- Que siempre quede al menos un dueño activo por barbería.

**Non-Goals:**
- No hay cobro ni planes (roadmap).
- No hay autoservicio de recuperación de cuentas más allá del link por email.

## Decisions

- **Invitación con token aleatorio de un solo uso, guardado como hash, con vencimiento de 7 días:** limita el daño si el link se filtra.
- **Alta de barbería mediante la función `create_shop`, que crea la barbería, el rol de dueño, las reglas y los datos iniciales en una transacción:** evita estados a medias.
- **Slug generado desde el nombre, único, con sufijo numérico ante colisiones y lista de nombres reservados:** evita choques con rutas como `admin` o `privacidad`.
- **El envío de email pasa por una interfaz con proveedor intercambiable:** en desarrollo se registra el link en consola sin datos reales.
- **Administradores de plataforma definidos en una tabla propia, nunca por un valor editable del perfil.**

## Risks / Trade-offs

- [Un dueño elimina al último dueño] → regla de la base que lo impide.
- [Registro masivo de barberías falsas] → Turnstile en el alta y límite por IP.
- [Emails de invitación en spam] → configurar dominio con SPF y DKIM durante el despliegue.
