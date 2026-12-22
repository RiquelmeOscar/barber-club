# 04. Validaciones y seguridad

Toda validación se hace **en el servidor** (restricciones de la base y funciones). Las del frontend son solo comodidad y se escriben con el mismo esquema `zod` que usan las funciones.

## Validaciones por campo

| Campo | Regla | Mensaje al usuario |
|---|---|---|
| Teléfono | Se interpreta como Argentina por defecto y se guarda en E.164 (`+549…` para celulares). Acepta `11 5555 1234`, `011 15 5555-1234`, `+54 9 11 5555 1234`. Acepta números internacionales válidos | "Revisá el número. Agregá el código de área, por ejemplo 11." |
| Nombre del cliente | 1 a 40 caracteres, sin espacios al inicio y al final, sin `<` ni `>`, sin saltos de línea | "Escribí el nombre (hasta 40 letras)." |
| Slug | `^[a-z0-9]+(-[a-z0-9]+)*$`, 3 a 40, único. Reservados: `admin`, `panel`, `api`, `login`, `b`, `tarjeta`, `privacidad`, `static`, `assets`, `www`, `app` | "Ese nombre de link ya existe o no es válido." |
| Nombre de barbería | 2 a 40 caracteres | |
| Frase | 0 a 30 caracteres | |
| Color de marca | `#RRGGBB`. Si el contraste del texto blanco o azul sobre ese color es menor a 3:1 en la píldora, se elige el texto automáticamente | |
| Puntos (reglas) | Entero 0 a 1000 | "Usá un número entre 0 y 1000." |
| Costo de premio | Entero 1 a 100000 | |
| Nombre de premio | 2 a 40. Descripción hasta 80 | |
| Premios activos | Máximo 20 por barbería | |
| Servicio | Nombre 2 a 40, precio entero 0 a 10.000.000. Máximo 30 | |
| Cooldown | Entero 0 a 1440 minutos | |
| Ajuste manual | Entero distinto de 0, valor absoluto hasta 500, motivo obligatorio (hasta 120) | "Escribí el motivo del ajuste." |
| Email de invitación | Formato válido, en minúsculas, un solo uso por barbería mientras esté abierta | |
| `idempotency_key` | UUID generado en el cliente por cada intento de acción | |

### Normalización de teléfonos argentinos
- Usar `libphonenumber-js` con país por defecto `AR`. Guardar siempre `E.164`.
- Un mismo número escrito de distintas formas debe dar el mismo resultado (ver casos PH-* en `06`).
- Sin código de área → inválido con mensaje claro. Nunca adivinar el área.
- Diferencia con el prototipo: el prototipo usaba los últimos 10 dígitos, lo que confunde números de países distintos.

## Reglas antifraude y de consistencia

| Riesgo | Control |
|---|---|
| Doble toque o reintento de red crea dos cortes | `idempotency_key` única por barbería (RN-06) |
| Dos barberos suman el mismo corte | Cooldown por cliente (RN-05) y bloqueo de la fila con `for update` |
| Canje simultáneo que deja saldo negativo | `CHECK (balance >= 0)` y bloqueo de fila. Solo uno de los canjes gana |
| Autoinvitación o invitación en círculo | `referred_by <> id`, un crédito por invitado (`one_referral_per_referred`), acreditación en la primera visita (RN-07) |
| Barbero que se regala puntos | Los ajustes son solo del dueño y quedan auditados. La sección Actividad muestra quién hizo cada movimiento |
| Movimientos editados para tapar errores | El libro es inmutable. Corrección solo con `void` (RN-03) |
| Barbero que ya no trabaja conserva acceso | El dueño lo quita del equipo. La sesión deja de tener permisos de inmediato (RLS evalúa en cada consulta) |
| Último dueño eliminado por error | `LAST_OWNER` impide quitarlo o degradarlo |

### Turnos

- Los pedidos tienen su propio límite: 10 por hora por IP y 5 por teléfono. Con 3 teléfonos desconocidos seguidos se pide verificación humana.
- El teléfono no alcanza para ver un turno: hace falta la clave que quedó en el celular que lo pidió. La base guarda solo su hash.
- Los horarios libres no dicen quién ocupa los demás.
- Quien sepa un teléfono anotado puede pedir a su nombre: por eso el dueño acepta cada pedido y hay un máximo de 2 abiertos.

## Modelo de amenazas

| Amenaza | Mitigación |
|---|---|
| Un cliente o un extraño lee datos de otras personas | RLS en todas las tablas. `anon` sin acceso directo. La consulta pública devuelve solo lo propio (nombre de pila, puntos, últimos movimientos) |
| Enumeración de teléfonos desde `/b/<slug>` | Límites por IP y por teléfono, Turnstile tras fallos, tiempos de respuesta parejos, registro de intentos |
| Barbero de la barbería A toca datos de la B | Todas las políticas y funciones filtran por `shop_id` con `is_member()`. Pruebas RLS obligatorias en `06` |
| Escalada de rol (barbero se hace dueño) | `shop_members` solo se modifica por funciones del dueño. Sin escrituras directas |
| XSS por nombres o premios | Se renderiza con `textContent` o escapado de React. Nunca `dangerouslySetInnerHTML` con datos de usuarios. CSP estricta |
| SQL injection | Solo consultas parametrizadas y funciones con argumentos tipados |
| Filtración de la clave de servicio | Solo en variables de entorno del servidor y del CI. Escaneo de secretos en CI (`gitleaks`) |
| CSRF o abuso de funciones | Las funciones exigen JWT de Supabase; las públicas limitan tasa |
| Spam de invitaciones por email | Máximo 10 invitaciones por barbería por día; solo dueños |
| Pérdida de datos | Backups diarios de Supabase, migraciones versionadas, restauración probada en staging antes del piloto |

## Cabeceras y configuración web

- HTTPS obligatorio, HSTS.
- `Content-Security-Policy` con `default-src 'self'`, y permisos explícitos solo para Supabase, Turnstile y Google Fonts (o fuentes autoalojadas).
- `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` vacío para cámara, micrófono y geolocalización.
- Cookies de sesión con `Secure` y `SameSite=Lax`.

## Privacidad y datos personales (Argentina)

Se guardan nombre de pila y teléfono de personas, por lo que aplica la normativa de protección de datos personales (Ley 25.326 y su autoridad, la AAIP). **Esto no es asesoramiento legal: validarlo con un profesional antes de salir de la etapa piloto**, en particular si hay que inscribir la base de datos y cómo se redacta la política.

Requisitos mínimos de producto:
1. **Consentimiento registrado:** al anotar al cliente, casilla obligatoria "El cliente acepta que {barbería} guarde su nombre y teléfono para el club de puntos". Se guarda `consent_at`.
2. **Marketing aparte:** una segunda casilla opcional, separada y sin marcar por defecto, para comunicaciones. Sin ella no se envía nada (`consent_marketing`).
3. **Política de privacidad** en `/privacidad`, enlazada desde la vista del cliente: qué se guarda, para qué, quién lo ve, cómo pedir la baja. Texto a revisar con un profesional.
4. **Derecho de baja y acceso:** el dueño puede anonimizar a un cliente (RN-13) y exportar sus datos a pedido.
5. **Minimización:** solo nombre de pila y teléfono. No se piden apellido, email ni DNI.
6. **Sin datos personales en logs** de aplicación ni en herramientas de monitoreo. Los hashes de IP y teléfono de `lookup_attempts` se depuran a los 30 días.
7. **Acceso mínimo:** cada barbería ve solo a sus clientes. El admin de plataforma no usa datos de clientes salvo soporte puntual.

## Auditoría

- `point_events` registra quién (`created_by`), cuándo y con qué motivo.
- Registrar también: cambios de reglas y premios, altas y bajas de miembros, anonimizaciones. Tabla `audit_log` simple (`shop_id`, `actor`, `action`, `detail`, `at`), solo escritura por funciones.

## Checklist de seguridad antes del piloto

- [ ] RLS activado y probado en todas las tablas (pgTAP en verde)
- [ ] Ninguna clave secreta en el repo ni en el bundle del frontend
- [ ] Límite de intentos y Turnstile activos en `public-lookup`
- [ ] CSP y cabeceras verificadas en producción
- [ ] Política de privacidad publicada y revisada
- [ ] Backup restaurado con éxito en staging
- [ ] Dependencias auditadas (`pnpm audit`) sin críticas abiertas
- [ ] Prueba de acceso cruzado entre dos barberías en staging
