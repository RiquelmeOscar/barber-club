# Design

## Context

Hoy (prototipo) cualquiera con el link lee los puntos de un hash de teléfono. En producción la tabla de clientes no es legible por el rol anónimo (ver `add-data-model-and-access-control`), así que la consulta pasa por una función de servidor con service role. Detalle en `docs/02-arquitectura-y-datos.md` y `docs/04-validaciones-y-seguridad.md`.

## Goals / Non-Goals

**Goals:**
- Que consultar los puntos propios sea rápido y no requiera cuenta.
- Que no se pueda enumerar quién es cliente ni obtener teléfonos o apellidos.
- Que el mismo teléfono escrito de distintas formas dé siempre el mismo cliente.

**Non-Goals:**
- No se implementa PIN del cliente (mejora M3 del roadmap); queda como decisión D7.
- No se envían avisos por WhatsApp.

## Decisions

- **Edge Function con service role y respuesta mínima:** el cliente nunca recibe filas de tablas, solo un objeto armado. Alternativa descartada: política de lectura anónima por teléfono, porque permitiría listar.
- **Límites en base de datos (`lookup_attempts`)** y no en memoria: sobreviven a reinicios y funcionan con varias instancias. Alternativa: Redis o Upstash, que se puede sumar si el volumen lo pide.
- **Turnstile tras 3 fallos desde la misma IP:** fricción solo para quien se comporta como atacante.
- **Tiempo de respuesta parejo exista o no el cliente:** reduce la señal de enumeración.
- **`libphonenumber-js` con país por defecto AR, E.164 como formato único:** reemplaza el "últimos 10 dígitos" del prototipo, que confundía países.
- **Hashes de IP y teléfono con sal del servidor:** los intentos no guardan datos personales en claro.

## Risks / Trade-offs

- [Consulta solo con teléfono es una autenticación débil] → los datos expuestos son de baja sensibilidad y están limitados; medir en el piloto y evaluar PIN (M3).
- [Usuarios legítimos detrás de una misma IP (por ejemplo WiFi de la barbería) llegan al límite] → límites generosos por IP y Turnstile en lugar de bloqueo duro.
- [Cambio de normalización rompe teléfonos ya guardados] → no hay datos de producción todavía; si los hubiera, migrar con un script y una prueba.
