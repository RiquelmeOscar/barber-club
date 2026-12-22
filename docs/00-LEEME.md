# Barber Club: paquete de especificación para agente de código

Sistema de fidelización por puntos para barberías, pensado para **muchas barberías en una sola plataforma**.
El cliente escanea un QR, entra con su teléfono y ve sus puntos y premios. El barbero suma cortes e invitados. El dueño configura reglas, premios y precios, y descarga una tarjeta con QR para plastificar.

Este paquete resume lo que ya funciona en el prototipo (una página hecha en Claude), lo que le falta para uso real, y cómo construirlo, probarlo y desplegarlo con un agente de código (Claude Code u otro).

## Contenido

| Archivo | Para qué sirve |
|---|---|
| `00-LEEME.md` | Este índice, estado actual y decisiones abiertas |
| `01-producto-y-reglas.md` | Roles, flujos, reglas de negocio, MVP vs. después, prototipo vs. producción |
| `02-arquitectura-y-datos.md` | Stack, estructura del repo, esquema SQL, RLS, funciones, URLs, entornos |
| `03-ux-pantallas-y-tarjeta.md` | Pantallas y estados, textos, diseño visual, especificación de la tarjeta imprimible |
| `04-validaciones-y-seguridad.md` | Validaciones por campo, antifraude, amenazas, privacidad |
| `05-onboarding-duenos-y-colaboradores.md` | Alta de barberías, invitar dueños y barberos, capacitación, piloto, plantillas de mensajes |
| `06-plan-de-pruebas.md` | Pirámide de pruebas, casos Given/When/Then, datos de prueba, CI |
| `07-mejoras-y-roadmap.md` | Limitaciones del prototipo, mejoras priorizadas, ideas de cobro |
| `08-prompt-agente-de-codigo.md` | Prompt listo para pegar, fases con criterios de aceptación |
| `09-publicacion-y-mantenimiento.md` | Dónde publicar, costos, pasos y mantenimiento |
| `10-modulo-turnos.md` | Módulo Turnos: reglas, pantallas, datos, pruebas y prompt |
| `CLAUDE.md` | Archivo de convenciones para la raíz del repo |
| `referencia-prototipo.html` | Código del prototipo (única página). Sirve como referencia de comportamiento y de la tarjeta |

## Cómo usarlo con un agente de código

1. Creá un repo vacío y copiá estos archivos en `docs/` (el `CLAUDE.md` va en la raíz).
2. Copiá `referencia-prototipo.html` a `docs/reference/`.
3. Abrí el agente en la raíz del repo y pegá el prompt de `08-prompt-agente-de-codigo.md`.
4. Que trabaje por fases (hay 9) y que abra un PR por fase con las pruebas en verde.
5. Antes de la Fase 8 (despliegue) vas a tener que crear cuentas y dar permisos. El agente tiene que pedírtelos, no asumirlos.

## Estado actual (prototipo)

- Una sola página con 4 vistas: inicio, cliente (`#b-<slug>`), panel del barbero (`#panel-<slug>`) y tarjeta QR (`#tarjeta-<slug>`).
- Datos en la base compartida del artifact. Roles según el nivel de acceso de Claude: Editor = dueño, Colaborador = barbero.
- Funciona para validar el flujo y mostrarlo a barberías.
- **Limitación principal:** para ver sus puntos, el cliente necesita una sesión de Claude. Por eso hace falta la versión con backend propio que se describe acá.

## Decisiones abiertas (respondelas antes o durante la Fase 0)

| # | Decisión | Recomendación por defecto |
|---|---|---|
| D1 | Backend | Supabase (Postgres + Auth + RLS + Edge Functions) |
| D2 | Hosting del frontend | Cloudflare Pages o Vercel |
| D3 | Nombre del producto y dominio | `Barber Club` + dominio propio. Hasta definirlo, `club.example.com` como placeholder |
| D4 | ¿Los puntos vencen? | No en el MVP. Está en el roadmap (mejora M7) |
| D5 | Cooldown entre visitas del mismo cliente | 120 minutos, configurable por barbería |
| D6 | ¿Cuándo se acreditan los puntos por invitar? | En la **primera visita** del invitado (en el prototipo es al anotarlo) |
| D7 | Verificación del cliente al consultar puntos | Solo teléfono con límite de intentos en el MVP. PIN de 4 dígitos como mejora M3 |
| D8 | ¿Se cobra a las barberías? | Piloto gratis con 3 barberías y medir antes de definir precio |
| D9 | Idioma | Solo español rioplatense (voseo) |

## Glosario

- **Barbería / shop:** un local o marca. Todo lo del sistema pertenece a una.
- **Dueño (owner):** configura la barbería y gestiona el equipo.
- **Barbero (barber):** registra clientes, visitas y canjes.
- **Cliente (customer):** persona anotada en el club de una barbería, identificada por su teléfono.
- **Movimiento (point_event):** cada suma o resta de puntos. Es el registro contable y no se edita.
- **Canje (redeem):** el cliente usa puntos para un premio.
