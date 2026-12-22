# 06. Plan de pruebas

Qué se prueba, con qué herramienta, y qué tiene que pasar para dar cada fase por terminada.

## Pirámide

| Nivel | Herramienta | Qué cubre |
|---|---|---|
| Unitarias | Vitest | Normalización de teléfono, cálculo de puntos y próximo premio, slug, formato de moneda, esquemas `zod` |
| Base de datos | pgTAP (`supabase test db`) | Restricciones, trigger de saldo, RLS, funciones y códigos de error |
| Integración | Vitest + `supabase-js` contra Supabase local | Edge Functions, límites de intentos, invitaciones |
| End to end | Playwright (Chromium, WebKit, móvil) | Flujos de usuario completos |
| Tarjeta | Vitest + `jsqr` + `pngjs` | El PNG se genera y su QR decodifica a la URL correcta |
| Accesibilidad | `@axe-core/playwright` | Sin violaciones graves ni críticas |
| Rendimiento | Lighthouse CI | `/b/<slug>` con puntaje de rendimiento 90 o más en móvil |
| Seguridad | pgTAP, pruebas de abuso, `gitleaks`, `pnpm audit` | Aislamiento entre barberías, enumeración, secretos |

## Datos de prueba (`supabase/seed.sql`)

- Barbería **A** (`barberia-a`) y barbería **B** (`barberia-b`) con reglas distintas (A: 10 / 5 / 0, B: 20 / 0 / 10 puntos).
- Usuarios: `owner-a`, `barber-a`, `owner-b`, `barber-b`, `outsider` (sin barbería), `platform-admin`.
- Clientes con teléfonos ficticios del rango `11 5555-0100` a `11 5555-0199`. No usar teléfonos reales.
- Premios en A: "10% de descuento" (50 pts) y "Corte gratis" (100 pts). B sin premios.
- Un cliente con 45 puntos, uno con 50 exactos, uno con 120.

## Casos de prueba

Formato Dado / Cuando / Entonces. Prefijos: PH teléfono, PT puntos, REG alta, VIS visita, RED canje, REF referidos, RLS acceso, INV invitaciones, LKP consulta pública, CRD tarjeta, UI interfaz, CON concurrencia, SEC seguridad.

### Teléfonos
| ID | Caso | Esperado |
|---|---|---|
| PH-01 | `11 5555 1234` | `+5491155551234` |
| PH-02 | `011 15 5555-1234` | `+5491155551234` |
| PH-03 | `+54 9 11 5555 1234` | `+5491155551234` |
| PH-04 | `+54 11 5555 1234` | Se normaliza al mismo número celular o se rechaza con mensaje claro (decidir y fijar en la prueba) |
| PH-05 | `5555-1234` (sin área) | Inválido, mensaje de código de área |
| PH-06 | `abc`, vacío, 5 dígitos | Inválido |
| PH-07 | `+598 99 123 456` (Uruguay) | Válido y guardado en E.164 |
| PH-08 | Mismo teléfono escrito de 3 formas en la misma barbería | Un solo cliente (`DUPLICATE_PHONE`) |

### Puntos y premios
| ID | Caso | Esperado |
|---|---|---|
| PT-01 | Visita en barbería con 10 pts por corte | Saldo +10 y un `point_event` tipo `visit` |
| PT-02 | Barbería con 0 pts por corte | Registra la visita (cuenta visitas) sin crear movimiento de puntos |
| PT-03 | Próximo premio con 45 pts y premios de 50 y 100 | Faltan 5 para el de 50 |
| PT-04 | Saldo 120 pts, premios 50 y 100 | Ambos "Disponible"; no hay próximo premio |
| PT-05 | Barbería sin premios | Vista cliente sin sección de premios ni barra |
| PT-06 | Saldo intentando quedar negativo por cualquier vía | Rechazado por el `CHECK` |

### Alta y visitas
| ID | Caso | Esperado |
|---|---|---|
| REG-01 | Alta con consentimiento | Cliente creado con `consent_at` |
| REG-02 | Alta sin consentimiento | Rechazada |
| REG-03 | Alta con puntos de bienvenida 10 | Saldo 10 y movimiento `welcome` |
| REG-04 | Nombre con `<script>` | Rechazado o escapado; nunca se ejecuta |
| VIS-01 | Dos visitas seguidas dentro del cooldown | La segunda falla con `COOLDOWN` |
| VIS-02 | Dueño fuerza la segunda visita con motivo | Se registra |
| VIS-03 | Barbero intenta forzar | `NOT_OWNER` |
| VIS-04 | Misma `idempotency_key` dos veces | Un solo movimiento; la segunda llamada devuelve el mismo resultado |
| VIS-05 | Barbería pausada | `SHOP_PAUSED` |

### Canje
| ID | Caso | Esperado |
|---|---|---|
| RED-01 | Canje con saldo suficiente | Saldo baja el costo; movimiento `redeem` negativo |
| RED-02 | Canje con saldo insuficiente | `INSUFFICIENT_POINTS`; sin cambios |
| RED-03 | Premio inactivo | `REWARD_INACTIVE` |
| RED-04 | Premio de otra barbería | Rechazado |

### Referidos
| ID | Caso | Esperado |
|---|---|---|
| REF-01 | Alta con invitador existente | Vínculo `referred_by`, **sin** puntos todavía |
| REF-02 | Primera visita del invitado | El invitador recibe `referral` una sola vez |
| REF-03 | Segunda visita del invitado | No hay nuevo crédito |
| REF-04 | Autoinvitación | Rechazada |
| REF-05 | Invitador inexistente | Se anota igual sin vínculo y avisa |
| REF-06 | Barbería con 0 pts por invitado | No se crea movimiento |

### Aislamiento y permisos (RLS)
| ID | Caso | Esperado |
|---|---|---|
| RLS-01 | `anon` consulta cualquier tabla | Vacío o error de permisos |
| RLS-02 | `barber-a` lee clientes de A | Ve los de A |
| RLS-03 | `barber-a` lee clientes de B | Vacío |
| RLS-04 | `barber-a` llama `add_visit` con cliente de B | `NOT_MEMBER` o `CUSTOMER_NOT_FOUND` |
| RLS-05 | `barber-a` intenta `insert` directo en `point_events` | Denegado |
| RLS-06 | `barber-a` intenta `update` o `delete` de un movimiento | Denegado |
| RLS-07 | `barber-a` intenta cambiar su rol a `owner` | Denegado |
| RLS-08 | `barber-a` intenta editar reglas o premios | Denegado |
| RLS-09 | `owner-a` edita reglas de A | Permitido |
| RLS-10 | `owner-a` edita reglas de B | Denegado |
| RLS-11 | `outsider` sin membresía | Sin acceso a nada |
| RLS-12 | `platform-admin` crea barbería | Permitido; los demás roles no |
| RLS-13 | Quitar al último dueño | `LAST_OWNER` |

### Invitaciones
| ID | Caso | Esperado |
|---|---|---|
| INV-01 | Dueño invita barbero | Se crea invitación y se envía el email (mock en pruebas) |
| INV-02 | Barbero intenta invitar | Denegado |
| INV-03 | Aceptar invitación vigente | Se crea la membresía con el rol correcto |
| INV-04 | Aceptar invitación vencida | `INVITE_EXPIRED` |
| INV-05 | Invitar dos veces al mismo email | Reutiliza la abierta, no duplica |
| INV-06 | Más de 10 invitaciones por día | Rechazada |
| INV-07 | Barbero quitado | Pierde acceso en la siguiente consulta |

### Consulta pública
| ID | Caso | Esperado |
|---|---|---|
| LKP-01 | Cliente existente | Devuelve nombre de pila, puntos, premios, últimos 6 movimientos y nada más |
| LKP-02 | Cliente inexistente | `found: false` sin datos |
| LKP-03 | 6 consultas en un minuto desde la misma IP | La sexta recibe límite de tasa |
| LKP-04 | Tras 3 fallos, sin token Turnstile | Exige verificación |
| LKP-05 | El mismo teléfono en dos barberías | Cada una devuelve su saldo por separado |
| LKP-06 | La respuesta no contiene teléfono, apellido ni IDs internos | Verificado por esquema |

### Tarjeta
| ID | Caso | Esperado |
|---|---|---|
| CRD-01 | Generar A5 | PNG de 1748 × 2480 |
| CRD-02 | Generar A6 | PNG de 1240 × 1748 |
| CRD-03 | Decodificar el QR del PNG | Igual a `https://<dominio>/b/<slug>?src=qr` |
| CRD-04 | Nombre de 40 caracteres | Se achica sin salirse de la cabecera |
| CRD-05 | Sin premios | Columna izquierda "Consultá en caja" |
| CRD-06 | 7 premios y 8 servicios | Se muestran 4 y 4 |
| CRD-07 | URL inválida | Sin QR y con aviso |
| CRD-08 | Color de marca muy claro | El texto de la píldora cambia para mantener contraste |

### Interfaz
| ID | Caso | Esperado |
|---|---|---|
| UI-01 | Flujo del cliente en 390 × 844 | Sin scroll horizontal, controles de al menos 44 px |
| UI-02 | Modo oscuro | Texto legible y fondos coherentes |
| UI-03 | Doble toque en **Corte realizado** | Un solo movimiento |
| UI-04 | Canje con confirmación | El primer toque arma, el segundo ejecuta; si pasan 4 s vuelve a **Canjear** |
| UI-05 | Barbero sin permisos | Cartel de solo lectura, sin botones de acción |
| UI-06 | Sin conexión | Mensaje claro, sin pantalla en blanco |
| UI-07 | Un campo de texto no pierde el foco cuando llegan datos en vivo | Verificado |

### Turnos

Casos TUR-01 a TUR-17 en `10-modulo-turnos.md`. Están en `supabase/tests/004-appointments.sql`, `tests/appointments.test.ts` y `e2e/appointments.spec.ts`.

### Concurrencia
| ID | Caso | Esperado |
|---|---|---|
| CON-01 | 20 canjes simultáneos con saldo para 1 | Exactamente 1 exitoso, saldo final correcto |
| CON-02 | 10 visitas simultáneas con claves distintas dentro del cooldown | Exactamente 1 exitosa |
| CON-03 | 10 reintentos con la misma clave | 1 movimiento |
| CON-04 | Dos barberos suman a la vez al mismo cliente | Sin pérdida de actualizaciones: la suma coincide con el libro |

### Seguridad
| ID | Caso | Esperado |
|---|---|---|
| SEC-01 | Inyección de SQL en teléfono, nombre y slug | Sin efecto |
| SEC-02 | XSS en nombre de barbería, premio y cliente | Se muestra como texto |
| SEC-03 | Buscar secretos en el repo y en el bundle | Ninguno |
| SEC-04 | Cabeceras en producción | CSP, HSTS y nosniff presentes |
| SEC-05 | Reutilizar un JWT de otra barbería | Sin acceso |
| SEC-06 | Invariante contable | Para cada cliente: `balance` = suma de sus `point_events` |

## Ejemplos de implementación

**pgTAP: aislamiento entre barberías**
```sql
begin;
select plan(3);

select tests.authenticate_as('barber-a');                     -- helper que fija auth.uid()
select is((select count(*) from customers where shop_id = tests.shop_id('barberia-b')), 0::bigint,
          'RLS-03: barber-a no ve clientes de B');
select throws_ok($$select add_visit(tests.shop_id('barberia-b'), tests.customer('b1'), 'k1')$$,
                 'NOT_MEMBER', null, 'RLS-04: no puede sumar visitas en B');

select tests.clear_authentication();                          -- anon
select is_empty($$select * from customers$$, 'RLS-01: anon no ve clientes');

select * from finish();
rollback;
```

**Playwright: alta y corte**
```ts
import { test, expect } from '@playwright/test';

test('barbero anota cliente y suma un corte', async ({ page }) => {
  await page.goto('/login');                       // sesión por fixture en la práctica
  await page.goto('/panel/barberia-a');
  await page.getByLabel('Nombre o teléfono del cliente').fill('11 5555 0150');
  await page.getByRole('button', { name: /Anotar a/ }).click();
  await page.getByLabel('Nombre').fill('Cliente Prueba');
  await page.getByLabel(/acepta que/i).check();
  await page.getByRole('button', { name: /Anotar en el club/ }).click();
  await page.getByRole('button', { name: /Corte realizado/ }).dblclick();   // doble toque a propósito
  await expect(page.getByText('10', { exact: true })).toBeVisible();        // un solo corte
});
```

**Vitest: el QR de la tarjeta lee la URL correcta**
```ts
import { PNG } from 'pngjs';
import jsQR from 'jsqr';
import { renderCardPng } from '../src/lib/card';

it('CRD-03: el QR decodifica a la URL de la barbería', async () => {
  const buf = await renderCardPng({ slug: 'barberia-a', baseUrl: 'https://club.example.com', width: 1748 });
  const png = PNG.sync.read(buf);
  const qr = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
  expect(qr?.data).toBe('https://club.example.com/b/barberia-a?src=qr');
});
```

**Invariante contable (SEC-06)**
```sql
select c.id from customers c
join lateral (select coalesce(sum(points),0) s from point_events e where e.customer_id = c.id) x on true
where c.balance <> x.s;   -- debe devolver 0 filas
```

## CI (GitHub Actions)

Pasos en orden: instalar pnpm y Node 20 → `supabase start` → `supabase db reset` (migraciones y seed) → `supabase test db` → `pnpm typecheck` → `pnpm lint` → `pnpm test` → `pnpm build` → `pnpm exec playwright install --with-deps` → `pnpm e2e` → Lighthouse CI → `gitleaks` → `pnpm audit --prod`. Subir como artefactos los reportes de Playwright y de Lighthouse. Un PR no se puede mezclar si algún paso falla.

## Criterios de aceptación por fase

Se detallan en `08`. Regla general: **cada fase termina con sus pruebas escritas, en verde en CI y con una nota en el PR sobre qué se probó y qué no**.

## Prueba de aceptación final (staging, con personas)

1. Dos dueños ficticios completan el asistente sin ayuda en menos de 10 minutos.
2. Cuatro personas (2 barberos y 2 "clientes") hacen el recorrido completo con sus propios celulares (iPhone y Android).
3. Se imprime y plastifica una tarjeta A6 y se escanea desde 30 y 40 cm con luz baja y normal.
4. Se restaura un backup en staging y se verifica el invariante SEC-06.
5. Se intenta acceder a la barbería B con el usuario de la A y falla.
