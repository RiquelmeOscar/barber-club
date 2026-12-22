# 02. Arquitectura y datos

## Stack recomendado

| Capa | Elección | Por qué |
|---|---|---|
| Base de datos y auth | Supabase (Postgres, Auth por email, RLS, Edge Functions) | Multi-tenant con reglas de acceso en la base, plan gratis suficiente para el piloto |
| Frontend | Vite + React + TypeScript, CSS con variables (sin framework de UI) | Liviano para celulares de gama media, el prototipo ya define tokens de diseño |
| Hosting | Cloudflare Pages o Vercel | Deploy por rama, HTTPS, dominio propio |
| Validación | `zod` compartido entre frontend y funciones | Una sola definición de cada regla |
| Teléfonos | `libphonenumber-js` | Normaliza formatos argentinos (`011 15 …`, `+54 9 …`) |
| QR | `qrcode-generator` o `qrcode` (nivel de corrección Q) | Probado en la tarjeta del prototipo |
| Pruebas | Vitest, pgTAP (Supabase), Playwright, `jsqr` | Ver `06` |
| Gestor de paquetes | pnpm, Node 20 | |

Alternativa válida: Firebase. Si se elige, hay que reproducir las mismas reglas con Security Rules y Cloud Functions, y el plan de pruebas aplica igual.

## Estructura del repo

```
/
├─ CLAUDE.md
├─ docs/                      (estos archivos)
├─ apps/web/                  (Vite + React + TS)
│  └─ src/
│     ├─ routes/              Home, Customer, Panel, Card, Login, Admin, Privacy
│     ├─ lib/                 supabase.ts, phone.ts, points.ts, card.ts, format.ts
│     └─ styles/              tokens.css
├─ supabase/
│  ├─ migrations/             SQL versionado
│  ├─ functions/
│  │  ├─ public-lookup/       consulta pública de puntos
│  │  └─ invite-member/       invitaciones por email
│  ├─ tests/                  pgTAP
│  └─ seed.sql                datos de prueba
├─ e2e/                       Playwright
└─ .github/workflows/ci.yml
```

## URLs

| Ruta | Quién | Contenido |
|---|---|---|
| `/` | Público | Presentación y acceso del equipo |
| `/b/<slug>` | Público (destino del QR) | Vista del cliente |
| `/login` | Equipo | Email con link mágico |
| `/panel/<slug>` | Dueño y barbero | Caja (con la lista de clientes), Actividad y Mi local (solo dueño: precios, premios, puntos, datos, equipo, tarjeta y pausa). Cada sección tiene su dirección, ver `03` |
| `/tarjeta/<slug>` | Dueño | Generador de la tarjeta |
| `/admin`, `/admin/nueva` | Admin de plataforma | Gestión y alta de barberías |
| `/privacidad` | Público | Política de privacidad |

El QR contiene `https://<dominio>/b/<slug>?src=qr`. Los slugs usan solo `a-z`, `0-9` y `-`.

## Esquema SQL (migración inicial)

```sql
create extension if not exists pgcrypto;

create table public.shops (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 40),
  name text not null check (char_length(name) between 2 and 40),
  tagline text check (char_length(tagline) <= 30),
  brand_color text not null default '#c8312b' check (brand_color ~* '^#[0-9a-f]{6}$'),
  pts_per_visit int not null default 10 check (pts_per_visit between 0 and 1000),
  pts_per_referral int not null default 5 check (pts_per_referral between 0 and 1000),
  pts_welcome int not null default 0 check (pts_welcome between 0 and 1000),
  visit_cooldown_minutes int not null default 120 check (visit_cooldown_minutes between 0 and 1440),
  timezone text not null default 'America/Argentina/Buenos_Aires',
  status text not null default 'active' check (status in ('active','paused','archived')),
  created_at timestamptz not null default now()
);

create table public.platform_admins (
  user_id uuid primary key references auth.users on delete cascade
);

create table public.shop_members (
  shop_id uuid not null references public.shops on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role text not null check (role in ('owner','barber')),
  display_name text check (char_length(display_name) <= 40),
  created_at timestamptz not null default now(),
  primary key (shop_id, user_id)
);

create table public.shop_invites (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops on delete cascade,
  email text not null check (email = lower(email)),
  role text not null check (role in ('owner','barber')),
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz,
  created_by uuid references auth.users,
  created_at timestamptz not null default now()
);
create unique index one_open_invite on public.shop_invites (shop_id, email) where accepted_at is null;

create table public.rewards (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops on delete cascade,
  name text not null check (char_length(name) between 2 and 40),
  description text check (char_length(description) <= 80),
  cost int not null check (cost between 1 and 100000),
  active boolean not null default true,
  sort int not null default 0
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops on delete cascade,
  name text not null check (char_length(name) between 2 and 40),
  price int not null check (price between 0 and 10000000),   -- pesos enteros
  active boolean not null default true,
  sort int not null default 0
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops on delete cascade,
  phone_e164 text check (phone_e164 ~ '^\+[1-9][0-9]{7,14}$'),   -- null si se anonimizó
  first_name text check (char_length(first_name) between 1 and 40),
  balance int not null default 0 check (balance >= 0),
  visits int not null default 0,
  referred_by uuid references public.customers(id),
  consent_at timestamptz not null,
  consent_marketing boolean not null default false,
  created_by uuid references auth.users,
  created_at timestamptz not null default now(),
  last_visit_at timestamptz,
  anonymized_at timestamptz,
  unique (shop_id, phone_e164),
  check (referred_by is distinct from id)
);

create table public.point_events (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops on delete cascade,
  customer_id uuid not null references public.customers,
  type text not null check (type in ('visit','referral','welcome','redeem','adjust','void')),
  points int not null check (points <> 0),
  reward_id uuid references public.rewards,
  source_customer_id uuid references public.customers,   -- en 'referral': el invitado
  voids_event_id uuid unique references public.point_events(id),
  note text check (char_length(note) <= 120),
  idempotency_key text not null,
  created_by uuid references auth.users,
  created_at timestamptz not null default now(),
  unique (shop_id, idempotency_key)
);
create unique index one_referral_per_referred
  on public.point_events (shop_id, source_customer_id) where type = 'referral';
create index on public.point_events (shop_id, created_at desc);
create index on public.point_events (customer_id, created_at desc);

-- Rate limit de la consulta pública
create table public.lookup_attempts (
  id bigserial primary key,
  ip_hash text not null,
  shop_id uuid,
  phone_hash text,
  ok boolean not null,
  at timestamptz not null default now()
);
create index on public.lookup_attempts (ip_hash, at desc);
create index on public.lookup_attempts (phone_hash, at desc);
```

### Trigger de saldo
```sql
create function public.apply_event_to_customer() returns trigger
language plpgsql as $$
begin
  update public.customers
     set balance = balance + new.points,                    -- falla por CHECK si queda < 0
         visits = visits + case when new.type = 'visit' then 1 else 0 end,
         last_visit_at = case when new.type = 'visit' then new.created_at else last_visit_at end
   where id = new.customer_id;
  return new;
end $$;
create trigger trg_apply_event after insert on public.point_events
for each row execute function public.apply_event_to_customer();

-- Inmutabilidad del libro
revoke update, delete on public.point_events from authenticated, anon;
```

## Seguridad de filas (RLS)

Todas las tablas con RLS activado. El rol `anon` no tiene acceso directo a ninguna tabla.

```sql
create function public.is_member(_shop uuid, _roles text[] default array['owner','barber'])
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from shop_members
                 where shop_id = _shop and user_id = auth.uid() and role = any(_roles));
$$;
create function public.is_platform_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from platform_admins where user_id = auth.uid());
$$;
```

| Tabla | SELECT | INSERT / UPDATE / DELETE |
|---|---|---|
| `shops` | miembros y admin de plataforma | UPDATE: dueño (solo columnas de configuración). INSERT y DELETE: solo por función del admin |
| `shop_members` | miembros de la misma barbería | Solo por función `invite`/`remove_member` (dueño) |
| `shop_invites` | dueños de la barbería | Solo por función |
| `rewards`, `services` | miembros | Dueño |
| `customers` | miembros | **Ninguno directo.** Solo por funciones |
| `point_events` | miembros | **Ninguno directo.** Solo por funciones |
| `lookup_attempts` | nadie | Solo Edge Function con service role |

## Funciones transaccionales (RPC)

Todas son `security definer`, validan `auth.uid()` y pertenencia, y fijan `search_path`. Devuelven errores con código estable.

| Función | Quién | Qué hace |
|---|---|---|
| `register_customer(shop, phone, first_name, referrer_phone?, consent, consent_marketing?, key)` | miembro | Crea el cliente (RN-04), registra consentimiento, suma bienvenida si hay, vincula invitador (sin acreditarlo todavía) |
| `add_visit(shop, customer, key, force?, note?)` | miembro | Bloquea la fila del cliente (`for update`), aplica cooldown (RN-05), inserta `visit`, y si es la primera visita y hay invitador, inserta `referral` (RN-07). `force` solo dueño |
| `redeem_reward(shop, customer, reward, key)` | miembro | Bloquea la fila, valida premio activo y saldo, inserta `redeem` con puntos negativos |
| `adjust_points(shop, customer, delta, note, key)` | dueño | Valida tope y motivo (RN-10) |
| `void_event(event, reason, key)` | dueño | Inserta `void` con puntos opuestos y `voids_event_id` (RN-11) |
| `anonymize_customer(customer)` | dueño | Borra nombre y teléfono, marca `anonymized_at` (RN-13) |
| `create_shop(slug, name, owner_email)` | admin de plataforma | Crea la barbería con defaults e invita al dueño |
| `set_member_role` / `remove_member` | dueño | Gestiona equipo. No se puede quitar al último dueño |
| `get_public_shop(slug)` | anon | Devuelve solo datos públicos: nombre, frase, color, reglas, premios activos, servicios activos con su duración y el nombre de quienes toman turnos |

Esqueleto de `add_visit`:
```sql
-- 1. exigir is_member(_shop) y shop.status = 'active'
-- 2. select ... from customers where id = _customer and shop_id = _shop and anonymized_at is null for update
-- 3. si existe point_events con (shop_id, idempotency_key) = (_shop, _key) devolver ese resultado
-- 4. cooldown: existe 'visit' del cliente con created_at > now() - make_interval(mins => shop.visit_cooldown_minutes)
--    y no (_force and is_member(_shop, '{owner}')) -> raise exception 'COOLDOWN'
-- 5. insert visit (points = shop.pts_per_visit) si pts_per_visit > 0
-- 6. si customer.visits = 0 (antes de este insert) y referred_by no es null y pts_per_referral > 0:
--    insert referral al invitador con source_customer_id = _customer, key = _key || ':ref'
-- 7. devolver el cliente actualizado y los eventos creados
```

Códigos de error: `NOT_MEMBER`, `NOT_OWNER`, `SHOP_PAUSED`, `CUSTOMER_NOT_FOUND`, `DUPLICATE_PHONE`, `INVALID_PHONE`, `COOLDOWN`, `INSUFFICIENT_POINTS`, `REWARD_INACTIVE`, `ADJUST_LIMIT`, `NOTE_REQUIRED`, `LAST_OWNER`, `INVITE_EXPIRED`.

### Turnos

Tablas `staff_hours`, `agenda_blocks`, `appointments` y `booking_attempts`, sin acceso directo para ningún rol: solo por funciones. El pedido del cliente entra por la función `request-appointment`, con el mismo esquema que `public-lookup`. Tablas, funciones y trampas conocidas en `10-modulo-turnos.md`.

## Consulta pública de puntos (Edge Function `public-lookup`)

Entrada: `{ slug, phone, turnstileToken? }`. Salida: `{ found, first_name, points, next_reward, rewards[], recent[] (máx. 6) }` y nada más.

- Usa service role, nunca expone tablas.
- Normaliza el teléfono igual que el frontend.
- **Límites:** 5 intentos por minuto por IP, 20 por hora por IP, 10 por hora por teléfono. Después del 3.º fallo desde la misma IP exige token de Cloudflare Turnstile.
- Responde en tiempo similar exista o no el cliente.
- No devuelve apellido, teléfono ni historial completo.
- Registra intentos con hash de IP y de teléfono (nunca en claro).

## Invitaciones (Edge Function `invite-member`)

1. El dueño (o el admin de plataforma) envía `{ shop, email, role }`.
2. La función valida permisos y crea `shop_invites`.
3. Usa `auth.admin.inviteUserByEmail` para mandar el link mágico.
4. Al primer ingreso, `accept_invite()` crea la fila en `shop_members` y marca `accepted_at`.
5. Las invitaciones vencen a los 7 días y se pueden reenviar o cancelar.

## Variables de entorno

| Variable | Dónde | Secreta |
|---|---|---|
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Frontend | No |
| `VITE_APP_BASE_URL` | Frontend | No |
| `VITE_TURNSTILE_SITE_KEY` | Frontend | No |
| `SUPABASE_SERVICE_ROLE_KEY` | Edge Functions y CI | **Sí. Nunca en el frontend ni en el repo** |
| `TURNSTILE_SECRET_KEY` | Edge Functions | **Sí** |
| `INVITE_FROM_EMAIL` | Edge Functions | No |

## Entornos

`local` (Supabase CLI con Docker) → `staging` (proyecto Supabase aparte + rama de preview) → `producción`. Migraciones solo con la CLI. Nada se cambia a mano en la base de producción.
