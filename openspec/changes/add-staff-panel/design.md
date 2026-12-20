# Design

## Context

Las pantallas y reglas de interfaz del panel están en `docs/03-ux-pantallas-y-tarjeta.md`. Las funciones del servidor y sus códigos de error vienen de `add-points-operations`. El prototipo (`docs/reference/referencia-prototipo.html`) muestra el comportamiento de Caja, Clientes, Actividad y Ajustes.

## Goals / Non-Goals

**Goals:**
- Anotar a un cliente nuevo en menos de 30 segundos y sumar un corte en menos de 10.
- Que un doble toque o un reintento nunca duplique una operación.
- Que la interfaz refleje los permisos reales, pero que la seguridad no dependa de ella.

**Non-Goals:**
- No se gestionan invitaciones ni alta de barberías (es `add-team-and-onboarding`).
- No hay reportes ni exportación (mejora M10 del roadmap).

## Decisions

- **Sesión de Supabase Auth por link mágico:** sin contraseñas que recordar para barberos. Alternativa descartada: usuario y contraseña, por fricción y por riesgo de contraseñas débiles.
- **Una `idempotency_key` UUID por intento de acción, reutilizada en reintentos de esa misma acción:** coincide con la regla RN-06.
- **Botones de escritura deshabilitados mientras hay una operación en curso, y doble paso en el canje con vencimiento de 4 segundos:** reduce errores humanos.
- **Listas con suscripción en vivo y formularios que no se recrean mientras la persona escribe:** evita perder el foco o el texto.
- **Ocultar Ajustes y el ajuste manual a los barberos:** comodidad de uso; la restricción real vive en la base.

## Risks / Trade-offs

- [El barbero cierra la pestaña a mitad de una operación] → la clave de idempotencia permite reintentar de forma segura; mostrar el último resultado en Actividad.
- [Celular con mala señal en el local] → mensajes claros de error y reintento manual; el modo sin conexión queda en el roadmap (M8).
- [Un barbero comparte su sesión] → el log registra quién hizo cada movimiento; el dueño puede quitar el acceso al instante.
