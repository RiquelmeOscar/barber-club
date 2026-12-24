# Identidad vigente: Espejo

**Aprobada el 24/12/2026.** Reemplaza a la dirección A, Señalética (azul, blanco, rojo, franja y Barlow). Plantilla aprobada: [plantilla-rediseno.html](../docs/reference/plantilla-rediseno.html).

Este documento manda sobre la identidad visual. En los demás documentos de esta carpeta, los colores, letras, radios y la franja que nombran son históricos; siguen vigentes sus reglas de uso, accesibilidad y movimiento. Los valores exactos están en `apps/web/src/styles/tokens.css`.

## Idea

La barbería de noche, en fotos reales ([FOTOS.md](FOTOS.md)): un espejo iluminado, fondo casi negro y un solo acento naranja quemado. El contenido va en tarjetas con luz en el borde superior.

## Color

- **El tema sigue al celular** (`prefers-color-scheme`). La foto es nocturna en los dos: con el tema cambian las tarjetas.
- **Naranja** (`--accent` en textos e íconos, `--accent-fill` en botones con texto blanco): acción, selección y sección actual.
- **Rojo** (`--danger`): solo errores, puntos que se restan y acciones que no se deshacen. Nunca comparte token con el acento.
- **Verde** (`--ok`): disponible, confirmado, puntos que se suman. **Amarillo** (`--warn`): esperando, en pausa.
- **`--shop`**, el color de cada barbería: solo la luz del espejo y la barra de avance. Ningún texto ni botón depende de él.
- `tests/tokens.test.ts` mide el contraste de cada par en los dos temas.

## Letra

**Figtree** 400, 500 y 600, autoalojada. Los títulos van en 500, sin mayúsculas. Los puntos van grandes y livianos. Barlow queda solo en la tarjeta impresa, que no cambia, y se descarga solo en esa pantalla.

## Componentes

| Pieza | Clase o archivo | Regla |
|---|---|---|
| Encabezado con foto | `Hero`, `Scene` | En páginas públicas y de ingreso, una foto por pantalla. En PC es el fondo de toda la página y lo que va fuera de las tarjetas usa los colores `--on-night`. Con `brand`, el nombre pasa a una línea y el saldo ocupa el lugar |
| Fondo del panel | `Scene` dentro de `TopBar` | Una foto por sección, fija detrás de toda la página en celular y PC, de noche en los dos temas. En PC va desenfocada |
| Tarjeta | `.panel` | Radio de 20 px, degradado y borde superior claro. Una tarjeta no va dentro de otra, salvo filas de `.menu` |
| Título y tarjetas sueltas | `.sec`, `.screen`, `.cards` | El título va afuera de la tarjeta |
| Ícono | `Icon`, `IconBox` | Trazo de 1,6, siempre junto a su texto |
| Inicial | `Avatar` | No hay fotos: solo guardamos el nombre de pila |
| Fecha | `DateBox` | Decorativa: la fecha también va escrita |
| Premio | `.reward`, `.seal` | El sello muestra el costo y se enciende cuando alcanza |
| Mosaico | `.tiles` | Solo en Mi local, con el valor actual de cada parte |
| Agenda | `.slot`, `.slot-card` | Hora a la izquierda, tarjeta a la derecha. Lo bloqueado va rayado |
| Calendario | `Calendar`, `.cal` | Semana que se desliza o mes completo. El día elegido va relleno, hoy con borde y un punto donde hay algo |
| Barra de navegación | `.appnav` | Flotante en el celular, columna en PC. Cuatro destinos como máximo |
| Barra de acción | `.actionbar` | Sobre la navegación, una sola acción principal |
| Aviso | `.toast` | Siempre arriba, lejos de las barras |

## Lo que se dejó afuera

- **Botón "+" central:** compite con la acción principal y el barbero no puede anotar turnos.
- **Explorar, Mensajes y campanita:** la app no tiene esas funciones.
- **`backdrop-filter`:** frena listas largas en celulares; el efecto se logra con degradados y bordes.
