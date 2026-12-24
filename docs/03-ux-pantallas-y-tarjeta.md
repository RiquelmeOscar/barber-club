# 03. UX, pantallas y tarjeta imprimible

## Principios

- Celular primero. El cliente y el barbero usan el teléfono, muchas veces con una mano.
- Pocas palabras, voseo rioplatense: "Escaneá", "Pedile a tu barbero", "Te faltan 20 puntos".
- Cada pantalla tiene estados explícitos: cargando, vacío, error, sin permiso.
- Objetivo de tiempo: anotar a un cliente nuevo en **menos de 30 segundos**, sumar un corte en **menos de 10**.

## Identidad visual: Espejo

La barbería de noche, con una foto real por pantalla (`design-system/FOTOS.md`), también detrás del panel del equipo: un espejo iluminado, fondo casi negro y un solo acento naranja. Aprobada el 24/12/2026; el detalle está en `design-system/IDENTIDAD_ESPEJO.md` y los valores en `apps/web/src/styles/tokens.css`.

| Token | Claro | Oscuro |
|---|---|---|
| `--bg` | `#f3f1ee` | `#0b0b0d` |
| `--surface` | `#ffffff` | `#17171a` |
| `--ink` | `#1b1816` | `#f5f2ef` |
| `--muted` | `#665e57` | `#aaa39d` |
| `--accent` (textos e íconos) | `#a94806` | `#f58a3c` |
| `--accent-fill` (botones, texto blanco) | `#c2560c` | igual |
| `--danger` (errores y restas) | `#b3261e` | `#ff8278` |
| `--ok` | `#17704a` | `#5fce98` |
| `--shop` (color de marca) | configurable | igual |

- Tipografía: **Figtree** (400, 500 y 600). Barlow y Barlow Condensed quedan solo en la tarjeta impresa.
- Tema claro y oscuro con `prefers-color-scheme`. El color de marca de la barbería se usa solo en elementos decorativos (luz del espejo, barra de progreso), no en botones, para garantizar contraste.
- Tamaño mínimo de toque 44 px. Inputs de 16 px para que iOS no haga zoom.
- Plantilla aprobada: `reference/plantilla-rediseno.html`. El prototipo original (`reference/referencia-prototipo.html`) queda como registro.

## Pantallas

### Cliente: `/b/<slug>`
Los puntos van primero: quien vuelve ve su saldo sin tocar nada y sin pasar por el formulario.

1. Encabezado con la foto del espejo (en PC, fondo de toda la página), la frase y el nombre. Con el saldo a la vista, el nombre pasa a una línea.
2. **Primera visita, o después de cambiar el teléfono:** formulario "Mis puntos" con el teléfono (`type=tel`, `autocomplete=tel`) y el botón **Ver mis puntos**.
3. **Con el teléfono encontrado o recordado en el celular**, el formulario no aparece. En su lugar, primero:
   - en el encabezado, "Hola, {nombre}", los puntos grandes, la barra hacia el próximo premio, "Te faltan N puntos para {premio}" y **Pedir turno** si la barbería toma turnos;
   - los turnos pedidos desde ese celular;
   - los premios, cada uno con su costo en un sello y la etiqueta **Disponible** o **Faltan N**, y "Para canjear, mostrá esta pantalla en la caja";
   - al pie, el enlace **¿No sos {nombre}? Cambiar teléfono**, que borra el teléfono guardado en ese celular y vuelve a mostrar el formulario.
4. Últimos movimientos, con signo y fecha.
5. Bloques informativos: "Cómo sumás puntos" (solo reglas activas) y "Precios".

A 360 × 640, los puntos y la acción **Pedir turno** entran en la primera pantalla.

| Estado | Texto |
|---|---|
| Teléfono inválido | "Revisá el número. Agregá el código de área, por ejemplo 11." |
| No está anotado | "Todavía no estás en el club. Pedile a tu barbero que te anote, son diez segundos." |
| Demasiados intentos | "Probaste muchas veces. Esperá un minuto y volvé a intentar." |
| Barbería pausada | "El club está en pausa por ahora. Tus puntos siguen guardados." |
| Sin conexión | "No hay conexión. Probá de nuevo en un momento." |

### Pedir turno: `/b/<slug>/turno`

Servicio, con quién, día, hora y teléfono en una sola pantalla. El día se elige en el mismo calendario que usa la agenda, con los días sin lugar apagados, y las horas van separadas en Mañana y Tarde. Los puntos siguen primero en `/b/<slug>`, con **Pedir turno** debajo del saldo; después aparecen los turnos pedidos desde ese celular. Detalle en `10`.

### Inicio e ingreso: `/` y `/login`
Al entrar, cada persona llega a su lugar: con una sola barbería, a su panel; con varias, a la última que abrió en ese celular; el administrador, a `/admin`. Solo elige en `/` quien tiene varias y todavía no abrió ninguna. En modo local y en la demo, `/` trae el campo del email, y `/` y `/login` muestran debajo la guía **Cómo probar la demo** (datos de cada perfil para escribir, qué probar y un QR del cliente), y cada perfil tiene una franja «Demo» con el único **Cerrar sesión**. Nada de eso existe en producción.

### Panel: `/panel/<slug>`
Encabezado de una línea con la barbería y el rol. Al tocar el nombre se abre un menú: cambiar de barbería (si hay más de una), ver como cliente y cerrar sesión.

Navegación: barra inferior en el celular y columna lateral desde 900 px, con los mismos destinos. Desde ese ancho, Caja muestra la lista y la ficha lado a lado. Al salir de una pantalla de Mi local con cambios sin guardar, se pregunta antes de descartarlos.

| Destino | Dirección | Quién lo ve |
|---|---|---|
| **Caja** | `/panel/<slug>` | Dueño y barbero |
| Ficha o alta de un cliente, desde Caja | `/panel/<slug>/cliente` | Dueño y barbero |
| **Turnos** | `/panel/<slug>/turnos` | Dueño y barbero |
| Anotar turno y Bloquear horario, desde Turnos | `/panel/<slug>/turnos/nuevo` y `/turnos/bloquear` | Dueño |
| **Actividad** | `/panel/<slug>/actividad` | Dueño, barbero y soporte |
| **Mi local** | `/panel/<slug>/local` | Dueño y soporte |
| Servicios y precios, desde Mi local | `/panel/<slug>/local/precios` | Dueño y soporte |
| Horarios, desde Mi local | `/panel/<slug>/local/horarios` | Dueño y soporte |
| Premios, desde Mi local | `/panel/<slug>/local/premios` | Dueño y soporte |
| Puntos, desde Mi local | `/panel/<slug>/local/puntos` | Dueño y soporte |
| Datos del local, desde Mi local | `/panel/<slug>/local/datos` | Dueño y soporte |
| Pausar el club, desde Mi local | `/panel/<slug>/local/pausa` | Dueño |
| Equipo, desde Mi local | `/panel/<slug>/local/equipo` | Dueño y soporte |

Una dirección que no corresponde al rol lleva a su primera sección; si es una parte de Mi local que no existe, a Mi local. El teléfono de un cliente nunca va en la dirección.

- **Caja:** un solo buscador, por nombre o teléfono, que filtra mientras se escribe la lista de clientes, ordenada por puntos. Toda la fila abre la ficha. Si se escribe un teléfono completo que no está, ofrece **Anotar a** ese número.
- **Alta:** nombre, invitador opcional, casilla de consentimiento obligatoria y botón grande **Anotar en el club**. Al terminar queda abierta la ficha.
- **Ficha:** nombre, teléfono, visitas, puntos grandes, lista de premios con **Canjear** (primer toque cambia a **Confirmar** por 4 segundos) y "Opciones del dueño" plegable (solo dueño). En el celular, **Corte realizado · +N pts** queda fijo sobre la barra de navegación. Después de sumar, ese lugar muestra el saldo nuevo y **Atender a otro**; si hay que esperar, muestra el motivo y, al dueño, **Sumar igual**.
- **Turnos:** pedidos por aceptar (solo dueño, con la cantidad en la pestaña) y la agenda en una sola lista, desde hoy en adelante, por persona o de todos. Arriba queda fija la semana: tocar un día lleva a él, y el nombre del mes abre el mes completo. El barbero solo mira. Detalle en `10`.
- **Actividad:** últimos 40 movimientos con persona, motivo, hora y signo. El dueño puede **Anular**.
- **Mi local:** mosaico con el valor actual de cada parte: servicios y precios, premios, puntos (con la espera entre cortes), datos del local (nombre, frase, color), equipo, tarjeta QR y pausar el club. Cada una abre una pantalla corta.
- **Pantallas de Mi local:** cada una guarda solo lo suyo. En el celular, **Guardar** queda fijo sobre la barra de navegación, con el error o el aviso "Tenés cambios sin guardar". Al guardar vuelve a Mi local, donde se ve el valor nuevo. Premios aclara que la lista puede quedar vacía.

Reglas de interfaz del panel:
- Mientras una operación está en curso, los botones de escritura se deshabilitan.
- Todo resultado de una acción muestra un aviso breve ("+10 pts para Lucas").
- El panel de un barbero sin permiso de escritura muestra un cartel claro y no ofrece acciones.
- Las listas se actualizan en vivo; los campos de formulario no se recrean mientras alguien escribe.

### Tarjeta: `/tarjeta/<slug>`
Vista previa, tamaño (A5 o A6), botón **Descargar PNG**. En producción el QR usa el dominio configurado; no hay que pegar ningún link.

### Equipo y alta: ver `05`.

## Tarjeta imprimible: especificación

Formato vertical con proporción de hoja A (1 : 1,4142). Todas las medidas están en unidades `u` = ancho / 100, así sirve para cualquier resolución.

| Tamaño | Papel | Píxeles a 300 dpi |
|---|---|---|
| A5 | 148 × 210 mm | 1748 × 2480 |
| A6 | 105 × 148 mm | 1240 × 1748 |

Colores fijos para imprimir (siempre fondo blanco, aunque el sitio esté en modo oscuro): azul `#10213a`, gris `#56678a`, rojo o color de marca, azul franja `#1f4f9c`.

| Zona | Posición | Contenido |
|---|---|---|
| Cabecera | y 0 a 26u | Fondo azul. Frase en mayúsculas (3,1u, espaciada). Nombre de la barbería en Barlow Condensed 700, hasta 12u, se achica hasta caber en 88u |
| Franja | y 26 a 29,2u | Paralelogramos diagonales rojo / blanco / azul / blanco, ancho 3,2u |
| Título | baseline 38u | "ESCANEÁ Y MIRÁ TUS PUNTOS", 5,6u |
| QR | caja x24 y41, 52u de lado | Borde azul 0,8u. Módulos dentro de 46u con 3u de margen. Corrección de errores **Q** |
| Pasos | baseline 97u | "1 Escaneá · 2 Poné tu teléfono · 3 Mirá tus puntos", 3,1u |
| Píldora de reglas | y 101 a 110u | Fondo del color de marca. Texto "Cada corte +10 pts · Amigo que traés +5 pts" (solo reglas activas). Color de texto por luminancia para asegurar contraste |
| Columnas | y 113 a 137u | Izquierda PREMIOS (hasta 4, nombre y costo). Derecha PRECIOS (hasta 4). Divisor vertical en x50 |
| Pie | baseline 140,2u | "Pedile a tu barbero que te anote en el club", 2,7u |

Reglas de contenido:
- Si no hay premios activos, la columna izquierda dice "Consultá en caja".
- Los textos largos se achican hasta el 50 % y luego se cortan con "…".
- Si la URL no es válida (no empieza con `https://`), el QR se reemplaza por un recuadro punteado con el aviso.
- El QR debe medir al menos 3 cm de lado impreso (en A6 mide unos 55 mm).

Recomendaciones físicas (para el dueño, ver `05`): impresión en papel de 150 g o más, plastificado **mate** para evitar reflejos sobre el QR, ubicar a la altura de los ojos cerca de la caja o del espejo, y probar el escaneo desde 30 a 40 cm antes de dejarla.

## Accesibilidad

- Contraste AA como mínimo en ambos temas.
- Foco visible en todo elemento interactivo; orden de tabulación lógico.
- Etiquetas `label` en todos los campos; barra de progreso con `role="progressbar"`.
- Avisos de resultado con `aria-live="polite"`.
- Respetar `prefers-reduced-motion`.
- La información nunca depende solo del color (las etiquetas "Disponible" y "Faltan N" llevan texto).
