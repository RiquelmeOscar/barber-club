# 07. Mejoras y roadmap

## Limitaciones del prototipo y cómo se resuelven

| # | Limitación actual | Riesgo | Solución en la versión de producción |
|---|---|---|---|
| L1 | El cliente necesita sesión de Claude para ver sus puntos | Bloquea el uso real | Backend propio con consulta pública controlada (`02`) |
| L2 | El ID del cliente es un hash del teléfono en un documento público | Se pueden probar teléfonos; privacidad débil | Consulta por servidor con límites y Turnstile (LKP-*) |
| L3 | Los roles dependen de cómo se comparte la página en Claude | Difícil de administrar y sin granularidad | Roles `owner` y `barber` por barbería, con RLS |
| L4 | Sin protección contra doble carga entre dispositivos | Cortes duplicados | `idempotency_key` y cooldown (RN-05, RN-06) |
| L5 | Cada operación son varias escrituras sin transacción | Estados a medias si se corta la red | Funciones transaccionales |
| L6 | El invitador recibe puntos al anotar al invitado, aunque no vuelva | Se pueden fabricar invitados falsos | Puntos en la primera visita (RN-07) |
| L7 | No se pueden corregir errores | El dueño depende de ajustes manuales | Anulación con motivo (RN-11) |
| L8 | No se guarda consentimiento ni hay baja | Riesgo legal | Consentimiento registrado y anonimización (RN-13) |
| L9 | El teléfono se reduce a los últimos 10 dígitos | Colisiones entre países; formatos mezclados | `libphonenumber-js` y E.164 |
| L10 | El log de actividad crece sin tope | Se llena la base | Índices, paginación y archivado a los 12 meses |
| L11 | Hay que pegar el link de la página para armar el QR | Errores y QR rotos | QR con dominio configurado |
| L12 | La tarjeta muestra solo 4 premios y 4 servicios y solo existe en PNG | Barberías con carta larga quedan cortas | Variantes de tarjeta y PDF (M5) |
| L13 | No hay reportes ni exportación | El dueño no ve el valor | Resumen semanal y CSV (M10) |
| L14 | Caja solo busca por teléfono | Lento si el cliente no lo recuerda | Búsqueda por nombre en Caja |

## Mejoras priorizadas

Escala: valor (Alto, Medio, Bajo) / esfuerzo (S, M, L).

### P1: antes del piloto o durante
| ID | Mejora | Valor | Esfuerzo | Nota |
|---|---|---|---|---|
| M1 | Puntos por invitar en la primera visita | Alto | S | Ya incluido en el MVP |
| M2 | Búsqueda por nombre en Caja con autocompletado | Alto | S | Mejora velocidad de caja |
| M3 | PIN de 4 dígitos del cliente (se define en la primera consulta) para ver puntos | Medio | M | Cierra el riesgo de que alguien consulte teléfonos ajenos. Agrega fricción: medir en el piloto |
| M4 | Instalación como app (PWA) con ícono en pantalla de inicio para el equipo | Alto | S | Acceso directo a Caja en 1 toque |

### P2: después del piloto
| ID | Mejora | Valor | Esfuerzo | Nota |
|---|---|---|---|---|
| M5 | Tarjeta en PDF, variantes (con o sin precios, solo QR para espejo) | Medio | M | PDF con `pdf-lib` |
| M6 | Aviso por WhatsApp al cliente cuando suma puntos o llega a un premio | Alto | L | Requiere opt-in (`consent_marketing`) y proveedor de WhatsApp Business. Medir costo |
| M7 | Vencimiento de puntos configurable (por ejemplo 12 meses) | Medio | M | Requiere vencimiento por lote (FIFO) en el libro |
| M8 | Modo sin conexión para Caja con cola de operaciones | Medio | L | Las `idempotency_key` ya lo permiten |
| M9 | Niveles (Bronce, Plata, Oro) con beneficios por antigüedad | Medio | M | |
| M10 | Resumen semanal para el dueño y exportación CSV | Alto | M | Clientes nuevos, cortes, canjes, clientes que no vuelven hace más de 45 días |
| M11 | Bonus de cumpleaños (requiere fecha opcional) | Bajo | S | Pedir solo día y mes, con consentimiento |
| M12 | Campañas por WhatsApp a clientes inactivos | Alto | L | Con opt-in, límites y baja fácil |

### P3: más adelante
| ID | Mejora | Valor | Esfuerzo |
|---|---|---|---|
| M13 | Varias sucursales por marca | Medio | M |
| M14 | Tarjeta en Apple Wallet y Google Wallet | Medio | L |
| M15 | Dominio propio por barbería (`club.mibarberia.com`) | Medio | M |
| M16 | Turnos: base hecha (`10`). Falta avisar al cliente, que cancele solo, mover un turno y repetirlo | Alto | L |
| M17 | Códigos QR únicos por cliente para escanear en caja | Medio | M |
| M18 | Metas y premios por visitas consecutivas | Bajo | M |
| M19 | Panel para la plataforma con métricas globales | Medio | M |

## Calidad: mejoras de ingeniería

- Observabilidad: errores en Sentry sin datos personales, métricas de latencia de `public-lookup`.
- Pruebas de carga con k6: 50 consultas por segundo a `/b/<slug>` y 5 escrituras por segundo.
- Alertas: tasa de errores, intentos de consulta bloqueados, fallas de invitaciones.
- Plan de restauración documentado y ensayado cada trimestre.
- Revisión de dependencias automática (Dependabot o Renovate).

## Ideas de cobro (para decidir después del piloto)

| Modelo | Idea |
|---|---|
| Suscripción mensual por barbería | Un precio fijo en pesos, con 30 días de prueba |
| Por cantidad de clientes activos | Tramos (hasta 200, hasta 1000, más) |
| Plan básico gratis + extras de pago | Gratis con puntos y tarjeta. De pago: WhatsApp, reportes, varias sucursales |
| Tarjeta impresa como servicio | Cobrar por el kit físico (impresión y plastificado) en el alta |

Antes de fijar precios: medir en el piloto cuántos clientes se anotan, cuánto vuelven y cuánto pagarían los dueños. Con inflación, preferir precios atados a una referencia (por ejemplo un corte) o revisarlos cada trimestre.
