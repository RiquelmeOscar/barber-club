# Fotos

Una foto real por pantalla, siempre una sola escena: nada de montajes. En el celular va en el encabezado; en PC es el fondo de toda la página. Los archivos están en `apps/web/src/assets`: uno para celular y otro `-wide` para PC, y cada equipo descarga solo el suyo.

| Archivo | Dónde se usa | Origen |
|---|---|---|
| `mirror` | Página de la barbería y puntos del cliente | Imagen generada con IA, aportada por el dueño del proyecto |
| `chair` | Pedir turno | Celular: la misma imagen generada. PC: [Kawê Rodrigues, Pexels](https://www.pexels.com/photo/empty-seats-in-barbershop-19664872/) |
| `lamps` | Inicio | [Jason Leung, Unsplash](https://unsplash.com/photos/2seUdPQNy_I) |
| `wall` | Entrar, privacidad y fondo del panel en PC | [Raphael Ragucci, Pexels](https://www.pexels.com/photo/interior-of-a-barber-shop-with-vintage-leather-chairs-and-checkered-floor-17665771/) |
| `kit` | Tarjeta del local | [Tony Flood, Pexels](https://www.pexels.com/photo/beard-grooming-tools-and-mirror-on-table-9201296/) |
| `tools` | Invitación al equipo | [Amr Taha, Unsplash](https://unsplash.com/photos/coOUTGlfI1Y) |

Las licencias de Pexels y Unsplash permiten el uso comercial y editar las fotos, sin obligación de nombrar al autor. No permiten venderlas sin cambios ni sugerir que una marca que aparece recomienda el producto.

## Reglas

- **Sin marcas ajenas:** se tapan carteles, logos y etiquetas de otros negocios. A `mirror`, `tools` y `wall` se les borraron; `chair-wide` se recortó.
- **Color de la barbería:** `mirror-light` es una máscara del aro de luz y toma `--shop`. Es decorativo.
- **Temas:** la foto es de noche en los dos. En claro cambian las tarjetas y, en el celular, todo lo que está debajo del encabezado. En el panel la tapa un velo (`--veil`) del color del fondo.
- **Texto sobre la foto:** contraste AA medido sobre la imagen ya oscurecida, a 390, 360 y 1280 px. Al cambiar una foto hay que volver a medir.
- **Peso:** hasta 120 KB por archivo, en WebP.
- **Accesibilidad:** son decorativas, con `aria-hidden`.

## Pendiente

La imagen de `mirror` llegó en 599 × 720 px: en PC se ve algo blanda. Conviene reemplazarla por el archivo original.
