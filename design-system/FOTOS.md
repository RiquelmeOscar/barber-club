# Fotos

Una foto real por pantalla, siempre una sola escena: nada de montajes. En las páginas públicas va en el encabezado del celular y, en PC, es el fondo de toda la página. En las pantallas del equipo es el fondo de toda la página en los dos. Los archivos están en `apps/web/src/assets`: uno para celular, `-wide` para PC y `-soft` (desenfocado) para el equipo en PC. Cada equipo descarga solo el suyo.

| Archivo | Dónde se usa | Origen |
|---|---|---|
| `mirror` | Página de la barbería, puntos del cliente y **Caja** | Imagen generada con IA, aportada por el dueño del proyecto |
| `chair` | Pedir turno y **Turnos** del equipo | Celular: la misma imagen generada. PC: [Kawê Rodrigues, Pexels](https://www.pexels.com/photo/empty-seats-in-barbershop-19664872/) |
| `lamps` | Inicio y **Plataforma** (administrador) | [Jason Leung, Unsplash](https://unsplash.com/photos/2seUdPQNy_I) |
| `wall` | Entrar, privacidad y **Mi local** | [Raphael Ragucci, Pexels](https://www.pexels.com/photo/interior-of-a-barber-shop-with-vintage-leather-chairs-and-checkered-floor-17665771/) |
| `kit` | Tarjeta del local | [Tony Flood, Pexels](https://www.pexels.com/photo/beard-grooming-tools-and-mirror-on-table-9201296/) |
| `tools` | Invitación al equipo y **Actividad** | [Amr Taha, Unsplash](https://unsplash.com/photos/coOUTGlfI1Y) |

Las licencias de Pexels y Unsplash permiten el uso comercial y editar las fotos, sin obligación de nombrar al autor. No permiten venderlas sin cambios ni sugerir que una marca que aparece recomienda el producto.

## Reglas

- **Sin marcas ajenas:** se tapan carteles, logos y etiquetas de otros negocios. A `mirror`, `tools` y `wall` se les borraron; `chair-wide` se recortó.
- **Color de la barbería:** `mirror-light` es una máscara del aro de luz y toma `--shop`. Es decorativo.
- **Temas:** la foto es de noche en los dos. En claro cambian las tarjetas y, en las páginas públicas del celular, todo lo que está debajo del encabezado. En el panel queda quieta detrás, bajo un velo (`--night-panel`), y el contenido se desplaza encima.
- **Desenfoque en PC:** la foto se estira y se ve más entre las tarjetas; suavizada, queda atrás y no se nota la falta de resolución. El desenfoque ya viene en el archivo: nunca con `filter`, que frena equipos modestos.
- **Textos sueltos en el panel:** usan `--on-night` con la sombra `--shadow-night`. Dentro de una tarjeta vuelven los colores del tema (`--card-*`).
- **Texto sobre la foto:** contraste AA medido sobre la imagen ya oscurecida, arriba, al medio y al final de la página, a 390, 360 y 1280 px. Al cambiar una foto hay que volver a medir.
- **Peso:** hasta 120 KB por archivo, en WebP.
- **Accesibilidad:** son decorativas, con `aria-hidden`.

## Pendiente

La imagen de `mirror` llegó en 599 × 720 px. En PC se disimula con un desenfoque suave. Conviene reemplazarla por el archivo original.
