# Diferencias entre `docs/` y el código

Leé esto antes de "corregir" algo que no coincide con la especificación.

## Decisiones pendientes de confirmar con el usuario

Son interpretaciones del agente donde la documentación dudaba o se contradecía. No las presentes como aprobadas.

| Tema | Qué dice `docs/` | Qué hace el código |
|---|---|---|
| Pausar | `05`: solo administrador. `03`: está en los ajustes del dueño | Ambos pueden. El dueño no levanta una pausa de la plataforma |
| Archivar | `05`: solo administrador. La primera versión de `03` lo ponía en los ajustes del dueño | Solo administrador |
| Soporte | `05`: puede buscar clientes | No ve caja, clientes ni nombres |
| Anular un corte | No aclara qué pasa con la espera | Descuenta la visita y libera la espera |
| Teléfonos argentinos | No aclara el 9 | `+54 11…` y `+54 9 11…` son el mismo celular |

## Diferencias de pantalla

| Tema | `docs/` | Código |
|---|---|---|
| Final del asistente | `05`: tarjeta y prueba guiada | Solo tarjeta |
| Ingreso | Link mágico por email | Elegir usuario, sin contraseña (local) |

## Simulado o pendiente

- Emails, Turnstile y Supabase real: no están. `apps/local-api` ocupa su lugar y es solo para uso local.
- Pruebas Playwright, integración continua y despliegue: no existen.
- `audit_log` se guarda, pero no tiene pantalla.
- Dos cajas a la vez: el bloqueo está escrito, pero la base local atiende de a un pedido, así que no está probado.
- Las tareas de `openspec/changes/` siguen sin marcar aunque haya código hecho.
