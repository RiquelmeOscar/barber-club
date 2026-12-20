# 05. Onboarding de dueños y colaboradores

Objetivo: que cada barbería quede funcionando en **una sola visita de 45 minutos**, con el dueño y los barberos ya dados de alta como colaboradores.

## Permisos por rol

| Acción | Barbero | Dueño | Admin de plataforma |
|---|:--:|:--:|:--:|
| Buscar clientes y ver sus puntos | Sí | Sí | Soporte |
| Anotar clientes nuevos | Sí | Sí | No |
| Registrar corte | Sí | Sí | No |
| Canjear premio | Sí | Sí | No |
| Forzar visita dentro del cooldown | No | Sí | No |
| Ajuste manual de puntos | No | Sí | No |
| Anular movimientos | No | Sí | No |
| Ver Actividad | Sí | Sí | Sí |
| Editar reglas, premios, precios, color | No | Sí | Sí |
| Invitar o quitar equipo | No | Sí | Sí |
| Anonimizar clientes | No | Sí | No |
| Generar la tarjeta QR | No | Sí | Sí |
| Crear, pausar o archivar barberías | No | No | Sí |

## Flujo de alta de una barbería

1. **Admin de plataforma** entra a `/admin` → **Nueva barbería**: nombre y email del dueño. El sistema propone el slug (editable).
2. El sistema crea la barbería con valores por defecto e **invita al dueño** por email (link mágico, vence a los 7 días).
3. El dueño toca el link, queda con sesión iniciada y ve el **asistente de 5 pasos**:
   1. Nombre, frase y color de marca.
   2. Reglas de puntos (corte, invitado, bienvenida). Con explicación en una línea de cada una.
   3. Premios: elegir una plantilla (solo corte gratis, descuento + corte gratis, ninguno) y ajustar.
   4. Servicios y precios.
   5. Equipo: invitar a los barberos (uno o varios emails).
4. El asistente termina en la **tarjeta QR** lista para descargar y una **prueba guiada**: anotar un cliente de prueba y sumarle un corte.
5. Los barberos reciben su invitación, tocan el link y entran directo a **Caja**.

Reglas del flujo:
- Un email puede ser dueño en una barbería y barbero en otra.
- Las invitaciones se pueden reenviar o cancelar mientras estén abiertas.
- Si el dueño no completa el asistente en 7 días, el admin recibe un aviso en `/admin` (estado "Pendiente de configuración").
- Al quitar a un barbero, pierde acceso de inmediato.

## Vista del admin de plataforma (`/admin`)

Lista de barberías con: estado (pendiente, activa, pausada), dueño, cantidad de barberos, clientes anotados, cortes de los últimos 7 días. Acciones: invitar dueño, reenviar invitación, pausar, archivar, abrir el panel como soporte (queda registrado en `audit_log`).

Cada barbería es una tarjeta con su estado y un botón, **Abrir como soporte**. Reenviar, pausar, reactivar y archivar están en **Más opciones**. El alta está en `/admin/nueva` y las archivadas, en una lista aparte.

## Checklist de lanzamiento por barbería

**Antes de la visita**
- [ ] Barbería creada y dueño invitado
- [ ] Dueño completó el asistente (o se hace en la visita)
- [ ] Tarjeta impresa y plastificada (mate), 2 copias: caja y espejo
- [ ] Dominio y QR probados desde un iPhone y un Android

**Durante la visita (45 min)**
- [ ] Todos los barberos con sesión iniciada en su celular y acceso directo en la pantalla de inicio
- [ ] Capacitación de 15 minutos (guion abajo)
- [ ] Cada barbero anota 1 cliente de prueba y le suma un corte
- [ ] Tarjeta ubicada a la altura de los ojos cerca de la caja
- [ ] Escaneo probado desde 30 a 40 cm con luz normal

**Primera semana**
- [ ] Llamado o mensaje al dueño el día 2 y el día 7
- [ ] Revisar en `/admin` cuántos clientes se anotaron y cuántos cortes se registraron
- [ ] Corregir lo que reporten (premios muy altos o bajos, textos)

## Guion de capacitación (15 minutos)

1. **El cliente (3 min):** mostrar la tarjeta. "El cliente escanea, pone su teléfono y ve sus puntos."
2. **Anotar a alguien nuevo (4 min):** Caja → teléfono → nombre → casilla de consentimiento → Anotar. Practicar con el teléfono del propio barbero.
3. **Sumar un corte (2 min):** Caja → buscar → **Corte realizado**. Mostrar el aviso verde.
4. **Canjear (2 min):** premio → Canjear → Confirmar. Explicar el doble paso.
5. **Errores comunes (2 min):** "Se sumó dos veces" (el sistema lo evita; mostrar el aviso de cooldown), "Me equivoqué de cliente" (avisar al dueño, que anula).
6. **Dudas y cierre (2 min):** a quién escribir si algo falla.

Regla de oro para el equipo: **anotar al cliente mientras se le corta el pelo o en la caja, nunca después.**

## Cómo los dueños ven su negocio (primera versión)

Sección Actividad con los últimos movimientos, y en Caja los clientes ordenados por puntos. Reportes de más detalle están en `07` (mejora M10).

## Plantillas de mensajes

Son **borradores** para que los revises y los mandes vos. Nada se envía solo.

**Al dueño (invitación previa al email)**
> Hola {nombre}, soy {tu nombre}. Armé el club de puntos para {barbería}: cada corte suma puntos y los clientes ganan premios. Te va a llegar un mail con un link para entrar; tocalo, elegí los premios que quieras y dejá cargados a tus barberos. Cualquier cosa, me escribís.

**A los barberos (los manda el dueño)**
> Equipo, desde hoy anotamos a los clientes en el club de puntos. Les llega un mail con el acceso. Entran, buscan al cliente por teléfono y le suman el corte. Si alguien duda, me preguntan a mí.

**A los clientes (los manda la barbería por su WhatsApp, con el consentimiento ya dado)**
> En {barbería} ahora sumás puntos en cada corte y cuando traés un amigo. Escaneá el QR del local o entrá a {link}, poné tu teléfono y mirá cuántos tenés. A los {N} puntos: {premio}.

**Recordatorio de canje (idea futura, requiere consentimiento de marketing)**
> {nombre}, ya tenés {puntos} puntos en {barbería}. Podés canjear {premio} en tu próxima visita.

## Piloto

Empezar con **3 barberías** durante 4 semanas.

| Métrica | Objetivo del piloto |
|---|---|
| Clientes anotados sobre cortes realizados | 50 % o más a la tercera semana |
| Tiempo promedio de alta de un cliente | Menos de 30 segundos |
| Clientes que vuelven en menos de 30 días (anotados vs. no anotados) | Comparar; hipótesis: los anotados vuelven más |
| Canjes realizados | Al menos uno por barbería |
| Incidentes de puntos mal cargados | Cero que no se hayan podido corregir con anulación |
| Satisfacción del barbero (1 a 5) | 4 o más |

Al final del piloto: entrevista corta con cada dueño y decisión sobre D8 (cobro).

## Ruta alternativa mientras no exista el backend propio

Con el prototipo en Claude se puede probar el flujo con el equipo, no con clientes finales:
- Compartir la página por email con el dueño como **Editor** (puede cambiar reglas y premios) y con los barberos como **Colaborador** (pueden registrar movimientos).
- Los clientes no pueden usarlo sin cuenta de Claude, por eso sirve para demostraciones y capacitación, no para el lanzamiento.
