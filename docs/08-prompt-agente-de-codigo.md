# 08. Prompt y plan de ejecución para el agente de código

## Prompt para pegar

```text
Vas a construir "Barber Club", un sistema de fidelización por puntos para barberías (multi-barbería).
Leé primero, en este orden: CLAUDE.md, docs/00-LEEME.md, docs/01 al 07, y docs/reference/referencia-prototipo.html
(el prototipo muestra el comportamiento y la tarjeta; NO lo copies tal cual, la arquitectura cambia).

Objetivo: dejar el sistema desplegado en staging, usable por dueños, barberos y clientes reales,
con pruebas automáticas en verde.

Cómo trabajar:
1. Trabajá por fases (las del archivo docs/08). Una rama y un PR por fase.
2. Antes de cada fase, escribí un plan corto. Al terminar, corré TODAS las pruebas y pegá el resultado en el PR.
3. Escribí primero las pruebas de la fase (docs/06) y después el código.
4. No avances a la fase siguiente si hay pruebas en rojo.
5. Lo que no entiendas o no esté decidido (docs/00, tabla de decisiones abiertas), preguntalo; no lo inventes.
6. Nunca guardes secretos en el repo. Usá variables de entorno y un archivo .env.example.
7. Pedime confirmación explícita antes de: crear cuentas o proyectos en servicios externos, gastar dinero,
   tocar producción, enviar emails o mensajes a personas reales, o borrar datos.
8. Español rioplatense (voseo) en toda la interfaz. Código, nombres técnicos y comentarios en inglés.
9. Si algo en los documentos se contradice o es inviable, proponé la corrección y esperá mi respuesta.

Empezá por la Fase 0 y mostrame el plan antes de escribir código.
```

## Fases y criterios de aceptación

### Fase 0. Preparación
- Repo con pnpm workspaces, Vite + React + TS, ESLint, Prettier, Vitest, Playwright, estructura de `02`.
- `CLAUDE.md` en la raíz. `.env.example`. CI mínimo que corre `typecheck`, `lint`, `test`, `build`.
- Supabase local con la CLI y `supabase/seed.sql` vacío.
- **Aceptación:** `pnpm install && pnpm test && pnpm build` pasan. El README explica cómo levantar todo en local.

### Fase 1. Base de datos y seguridad
- Migración inicial (`02`): tablas, restricciones, índices, trigger de saldo, inmutabilidad del libro.
- Funciones `is_member`, `is_platform_admin` y políticas RLS.
- Seed de pruebas (`06`).
- **Aceptación:** pruebas pgTAP de RLS-01 a RLS-13 y PT-06 y SEC-06 en verde. Ninguna tabla sin RLS.

### Fase 2. Funciones transaccionales
- `register_customer`, `add_visit`, `redeem_reward`, `adjust_points`, `void_event`, `anonymize_customer`, `create_shop`, gestión de miembros, `get_public_shop`.
- Códigos de error estables (`02`).
- **Aceptación:** REG-*, VIS-*, RED-*, REF-*, PT-* y CON-* en verde (pgTAP y pruebas de integración).

### Fase 3. Consulta pública
- Edge Function `public-lookup` con límites, Turnstile y respuesta mínima.
- Librería de teléfonos (`libphonenumber-js`) con las pruebas PH-*.
- **Aceptación:** LKP-01 a LKP-06 y PH-01 a PH-08 en verde. Medir y registrar el tiempo de respuesta con y sin cliente existente.

### Fase 4. Vista del cliente
- Ruta `/b/<slug>` según `03`, con estados (cargando, vacío, error, límite de intentos, pausada).
- Teléfono recordado en el celular. Tema claro y oscuro. Accesibilidad.
- **Aceptación:** UI-01, UI-02, UI-06, axe sin violaciones graves, Lighthouse móvil 90 o más.

### Fase 5. Panel del equipo
- Login por email, Caja, Clientes, Actividad, Ajustes (reglas, premios, servicios).
- `idempotency_key` generada en el cliente en cada intento, botones bloqueados durante la operación, doble paso en el canje.
- **Aceptación:** UI-03 a UI-07, flujo e2e de alta + corte + canje, ajustes y anulaciones desde la interfaz.

### Fase 6. Tarjeta imprimible
- Generador según `03` (portar la lógica de `drawCard` del prototipo), PNG en A5 y A6, descarga.
- QR con el dominio configurado, nivel de corrección Q.
- **Aceptación:** CRD-01 a CRD-08 en verde, incluida la decodificación del QR.

### Fase 7. Equipo, invitaciones y alta de barberías
- `/admin`, asistente de 5 pasos del dueño, invitaciones por email (con proveedor simulado en pruebas), `accept_invite`.
- **Aceptación:** INV-01 a INV-07 y el recorrido completo de `05` en e2e.

### Fase 8. Despliegue y verificación
- **Pedirme** antes: crear proyecto de Supabase (staging y producción), proyecto de hosting, dominio, claves de Turnstile y proveedor de email.
- Pipeline de despliegue por rama, migraciones desde la CLI, variables de entorno cargadas en cada entorno.
- Script de humo contra staging: crea una barbería de prueba, anota un cliente, suma un corte, consulta públicamente y limpia.
- **Aceptación:** CI completo en verde, humo en verde, checklist de seguridad de `04` completo, prueba de acceso cruzado entre barberías y restauración de backup en staging documentadas.

### Fase 9. Piloto
- Documentar en el README: cómo dar de alta una barbería, cómo restaurar un backup, cómo revisar errores.
- Cargar la primera barbería real **solo con mi aprobación**.
- **Aceptación:** checklist de lanzamiento de `05` completa para la primera barbería.

## Definición de terminado (aplica a cada PR)

- [ ] Pruebas nuevas escritas y en verde en CI
- [ ] Sin `console.log` con datos personales ni secretos
- [ ] Migraciones nuevas con su prueba pgTAP
- [ ] Textos de interfaz revisados en voseo rioplatense
- [ ] Descripción del PR con qué se probó, qué no, y riesgos conocidos
- [ ] Documentos de `docs/` actualizados si cambió alguna regla

## Preguntas que el agente debe hacerte en la Fase 0

1. ¿Supabase y Cloudflare Pages o Vercel, o preferís otro proveedor? (D1, D2)
2. ¿Nombre del producto y dominio? (D3)
3. ¿Cooldown de 120 minutos por defecto? (D5)
4. ¿Puntos por invitar en la primera visita? (D6)
5. ¿Consulta solo con teléfono en el piloto o con PIN desde el inicio? (D7)
6. ¿Quién va a revisar la política de privacidad? (`04`)
7. ¿Con qué proveedor de email se mandan las invitaciones?
