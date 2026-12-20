# 09. Publicación y mantenimiento

Cómo poner Barber Club en línea, cuánto cuesta y cómo se mantiene. Precios leídos en las páginas oficiales el 20/12/2026: confirmalos antes de contratar.

**Estado: propuesta.** Todavía no se creó ninguna cuenta ni se contrató nada.

## Recomendación

| Parte | Servicio | Por qué |
|---|---|---|
| Base de datos, ingreso y funciones | **Supabase**, región São Paulo (`sa-east-1`) | Las migraciones y los permisos ya están escritos para Supabase. La región no se puede cambiar después |
| Página web | **Cloudflare Workers** (archivos estáticos) | Servir la web es gratis y sin límite de pedidos. Vercel gratis no permite uso comercial |
| Emails de ingreso e invitación | **Resend** | 100 por día y 3.000 por mes gratis. Exige un dominio propio |
| Antirrobots | **Cloudflare Turnstile** | Gratis. Reemplaza al botón "Soy una persona" |
| Dominio | **.com.ar** en NIC Argentina | $8.500 por año. Necesita CUIT o CUIL y clave fiscal |
| Código y pruebas automáticas | **GitHub**, repositorio privado | Guarda el historial y permite volver atrás. Hoy el proyecto no tiene ninguna copia con historial |

## Costo

| Etapa | Por mes | Por año | Alcance |
|---|---|---|---|
| **Prueba en línea** | USD 0 | $8.500 del dominio | Clientes inventados, vos y unos pocos barberos |
| **Piloto con clientes reales** | USD 25 (Supabase Pro) | $8.500 del dominio | Suma respaldo diario por 7 días y no se pausa |

El plan gratis de Supabase **no sirve para clientes reales**: no tiene respaldos automáticos y se pausa tras una semana sin uso. Pro trae activado un tope de gasto. Si el proyecto de pruebas queda en otra organización gratuita, no suma costo; dentro de la organización Pro costaría unos USD 10 más.

## Lo que se descartó

- **Abrir la versión local a internet o al WiFi** (túnel o IP de la computadora): entra cualquiera, porque el ingreso local no tiene contraseña.
- **Servidor propio (VPS):** actualizaciones, respaldos y seguridad quedarían a nuestro cargo.
- **Los emails que trae Supabase:** 2 por hora y solo a miembros de la organización.

## Qué falta programar

Las pantallas y las reglas no cambian. Falta reemplazar lo simulado:

1. **Conexión con Supabase** en `apps/web/src/lib/backend.ts`, conservando el modo local.
2. **Ingreso por email con código de 6 dígitos**, además del enlace. En el celular el enlace puede abrirse en otro navegador y dejar la sesión ahí; el código evita ese problema. Con Resend conectado se puede editar la plantilla del email.
3. **Función `public-lookup`** con Turnstile y los límites que ya están en la base.
4. **Emails de invitación.** En la prueba se puede seguir copiando el link a mano.
5. **Limpieza programada** de `lookup_attempts` (`purge_lookup_attempts`, 30 días).
6. **Cabeceras de seguridad** (`_headers`) y rutas de la web (`not_found_handling: "single-page-application"`).
7. **Automatización:** pruebas en cada cambio y publicación a mano.
8. **Dos cajas a la vez:** probar el bloqueo en Supabase, porque la base local atiende de a un pedido.

## Pasos para la prueba en línea

Los pasos marcados con 👤 los hacés vos, porque crean cuentas, piden tus datos o implican un pago. Nunca pegues una clave en el chat.

1. 👤 Elegir nombre y dominio. Registrarlo en nic.ar.
2. 👤 Crear las cuentas de GitHub, Supabase, Cloudflare y Resend, todas con verificación en dos pasos.
3. Instalar Git y subir el proyecto a un repositorio privado.
4. Programar lo que falta para la prueba (puntos 1, 2, 3 y 6).
5. 👤 Crear en Supabase el proyecto `barber-club-pruebas`, en São Paulo. Aplicar las migraciones, **sin** `seed.sql`: sus usuarios no son para internet.
6. 👤 Delegar el dominio a Cloudflare desde NIC Argentina. Verificarlo en Resend (SPF y DKIM) y conectar Resend a Supabase.
7. 👤 Cargar las claves secretas en cada panel.
8. Publicar en `pruebas.<dominio>`, con una marca visible de "Pruebas" y sin aparecer en buscadores.
9. Crear el primer administrador en la base y, desde `/admin/nueva`, una barbería de prueba.
10. Recorrer la lista de control desde un iPhone y un Android.

### Lista de control

- [ ] El email de ingreso llega en menos de un minuto y no va a spam
- [ ] La sesión sigue abierta al día siguiente
- [ ] Anotar, sumar, canjear y anular desde un celular, con el teclado abierto
- [ ] El QR impreso abre la barbería correcta
- [ ] Un barbero no puede ver otra barbería
- [ ] Dos celulares suman un corte al mismo cliente a la vez: se registra uno solo
- [ ] Después de 3 búsquedas fallidas aparece Turnstile
- [ ] Sin sesión, las tablas no se pueden leer desde afuera

## Antes de usar clientes reales

1. Pasar a Supabase Pro, en un proyecto nuevo y con claves distintas de las de pruebas.
2. Restaurar un respaldo en el proyecto de pruebas y comprobar los saldos.
3. Hacer revisar la política de privacidad por un profesional (Ley 25.326).
4. Completar la lista de seguridad de `docs/04`.
5. Recién ahí, imprimir la tarjeta con el dominio definitivo: cambiarlo después deja inútiles las ya impresas.

## Mantenimiento

| Cuándo | Qué | Tiempo |
|---|---|---|
| Cada cambio | Pasan las pruebas, se publica en pruebas, se mira y después se publica | Automático, más una revisión |
| Cada semana | Errores en Supabase y Cloudflare, uso de emails | 10 min |
| Cada mes | Actualizar dependencias, `pnpm audit`, revisar consumo y accesos | 30 a 60 min |
| Cada 3 meses | Ensayar la restauración de un respaldo | 1 h |
| Cada año | Renovar el dominio | 10 min |

Los tiempos son estimaciones para una persona.

- **Volver atrás:** la web se revierte a la versión anterior desde Cloudflare. La base no: cada migración tiene que funcionar también con la versión anterior de la web, y un error se arregla con otra migración.
- **Publicar a mano:** en un repositorio privado, el plan gratis de GitHub no ofrece aprobaciones previas. La publicación a producción se inicia a mano, que cumple la misma función.
- **Durante la prueba gratis:** si el proyecto se pausa, se reactiva desde el panel de Supabase. Si hay algo que no querés perder, exportalo: no hay respaldo.

## Fuentes

- Supabase: [precios](https://supabase.com/pricing), [emails](https://supabase.com/docs/guides/auth/auth-smtp), [plantillas](https://supabase.com/changelog/46599-changes-to-email-template-customisation-on-free-tier), [regiones](https://supabase.com/docs/guides/platform/regions)
- Cloudflare: [archivos estáticos](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/), [rutas y cabeceras](https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/), [Turnstile](https://developers.cloudflare.com/turnstile/plans/)
- [Resend: precios](https://resend.com/pricing) y [dominios](https://resend.com/docs/dashboard/domains/introduction)
- [Vercel: condiciones](https://vercel.com/legal/terms)
- [NIC Argentina: aranceles](https://nic.ar/es/dominios/aranceles)
- GitHub: [Actions](https://docs.github.com/en/billing/concepts/product-billing/github-actions) y [entornos](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments)
