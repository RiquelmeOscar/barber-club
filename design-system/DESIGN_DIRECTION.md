# Dirección visual

> **Identidad anterior.** Desde el 24/12/2026 rige [IDENTIDAD_ESPEJO.md](IDENTIDAD_ESPEJO.md). Los colores, letras y medidas de este documento son históricos; las reglas de uso siguen vigentes.

**Etapa 3. Fecha: 20/12/2026. Estado: elegida la opción A, Señalética.** El responsable la eligió el 20/12/2026 y con eso aprobó también el cambio de la sección 2, los puntos primero.

Consecuencias:

- La identidad de `docs/03` y `barber-club-ux-movil` sigue vigente: no hay que cambiar esos documentos por la identidad.
- La tarjeta impresa no cambia.
- El cambio de "los puntos primero" se implementa en la Etapa 6. En ese mismo cambio hay que actualizar `docs/03` (flujo F1 de la página del cliente) y `barber-club-manual`.
- Los valores quedan en [DESIGN_TOKENS.md](DESIGN_TOKENS.md).

Las opciones B y C quedan documentadas abajo como registro de la decisión.

Bocetos: [bocetos/etapa3-direcciones.html](bocetos/etapa3-direcciones.html). Capturas: `assets/screenshots/boceto-A-senaletica.jpg`, `boceto-B-oficio.jpg` y `boceto-C-dark-luxury.jpg`.

Para verlos, abrí el HTML en un navegador. Las fuentes están en `bocetos/fonts/` (Barlow, licencia SIL OFL). Si el navegador bloquea archivos locales, serví la carpeta `bocetos/` con cualquier servidor estático.

## 1. Qué se comparó

- **Las mismas dos pantallas en las tres opciones:**
  - la página del cliente, cuando ya tiene el teléfono recordado;
  - la ficha de la Caja vista por el dueño.
- **Mismos datos:** Martina con 60 puntos y Joaquín con 120, de `supabase/seed.sql`.
- **Misma estructura:** solo cambian colores, tipografía, radios y adornos, para que la comparación sea de identidad y no de diseño de pantalla.
- **Cada opción en claro y en oscuro.**

## 2. Cambio común a las tres: los puntos primero

Hoy, quien vuelve a la página del cliente ve primero el formulario del teléfono, y los puntos empiezan a 448 px de 844 (O1 en `AUDIT.md`). En los bocetos:

- los puntos ocupan el primer bloque y terminan a unos **310 px**, dentro de la primera pantalla incluso a 360 × 640;
- el formulario se reemplaza por el enlace **"¿No sos Martina? Cambiar teléfono"**, que también cumple la función de **"Olvidar mi teléfono en este celular"**.

**Es un cambio de estructura y necesita tu aprobación** (`barber-club-ux-movil`, regla 5). No cambia la cantidad de toques: el cliente que vuelve sigue viendo sus puntos sin tocar nada. Quien entra por primera vez sigue viendo el formulario arriba. Ese estado no se bocetó.

**Otro cambio, menor:** la frase de la barbería pasa de mayúsculas espaciadas a texto normal. La skill `frontend-design` señala las etiquetas en mayúsculas sobre los títulos como un rasgo genérico.

## 3. Las tres opciones

### A. Señalética: la identidad actual, ordenada

Azul marino, blanco y rojo, la franja de barbero y Barlow. Cambian la jerarquía y el contraste, no el carácter.

| Token | Claro | Oscuro |
|---|---|---|
| Fondo (`--bg`) | #eef1f6 | #0a1424 |
| Superficie (`--surface`) | #ffffff | #12223a |
| Texto (`--ink`) | #0f1f38 | #eaf0f9 |
| Texto secundario (`--muted`) | #4f6082 (antes #56678a) | #97aac7 |
| Encabezado (`--navy`) | #10213a | #0d1a2e |
| Acción principal (`--accent`) | #c8312b | #ff6b61 |
| Premio disponible (`--ok`) | #17744a | #4cc58a |

Tipografía: Barlow Condensed 700 en títulos y números, Barlow en el texto. Radios de 8 a 14 px.

- **A favor:**
  - Ningún choque con `docs/03` ni con la tarjeta impresa.
  - Costo casi nulo: son los tokens de hoy.
  - La franja ya la distingue de cualquier otra app de puntos.
- **En contra:**
  - No responde al pedido de un producto "premium".
  - Se sigue viendo como señalética, no como un lugar.
  - El azul frío no evoca materiales del oficio.

### B. Oficio: camino intermedio

Carbón cálido en lugar de azul marino. La franja y sus tres colores quedan como acento. El dorado aparece solo para marcar un premio disponible, y los nombres van en Barlow Condensed 800 en mayúsculas.

| Token | Claro | Oscuro |
|---|---|---|
| Fondo | #f2f0eb | #121110 |
| Superficie | #ffffff | #1c1a17 |
| Texto | #1d1b18 | #f1eee8 |
| Texto secundario | #5e5850 | #b3aca1 |
| Encabezado y bloque de puntos | #1d1b18 | #0b0a09 y #24211d |
| Acción principal | #b3261e | #ff6b61 |
| Premio disponible (nuevo `--reward`) | texto #6e5214 sobre #f6ecd2 | texto #e2bd6a sobre #2b2416 |
| Franja | rojo, crema #f7f5f0 y azul #1f4f9c | igual |

Radios de 10 a 14 px.

- **A favor:**
  - Conserva lo más propio del producto: la franja, el rojo y el azul.
  - El dorado tiene un significado ("esto ya lo podés canjear") y no es decoración.
  - El bloque de puntos oscuro con la franja abajo funciona como un ticket: es el único elemento memorable, y el resto queda tranquilo.
  - Costo bajo: los mismos nombres de variables más una nueva (`--reward`).
- **En contra:**
  - Cambia el azul marino por carbón, así que hay que actualizar `docs/03`, `barber-club-ux-movil` y la tarjeta impresa.
  - Un fondo casi negro con un acento rojo está cerca de un estilo genérico; lo compensan la franja tricolor y el dorado.
  - Las mayúsculas en los nombres se leen peor con nombres largos: hay que probarlas con 40 letras.

### C. Dark Luxury: la dirección del brief, pura

Carbón y bronce, sin franja, bordes rectos y títulos en mayúsculas espaciadas. Oscuro por defecto.

| Token | Oscuro | Claro |
|---|---|---|
| Fondo | #0f0e0d | #f4f1ec |
| Superficie | #191715 | #fbfaf7 |
| Texto | #efe9df | #1a1816 |
| Texto secundario | #a79d8f | #5f574d |
| Acción principal | #c99a5b con texto #1a140c | #1a1816 con texto #efe9df |
| Bronce de acento | #d6a868 | #7a5420 |

Radios de 4 a 6 px. Barlow Condensed 600 con 0,06 em de espaciado.

- **A favor:** es la más "lujosa" a primera vista y la más cercana a lo que pide el brief.
- **En contra:**
  - Elimina la franja, que es lo único que nadie más tiene.
  - Contradice por completo `docs/03` y `barber-club-ux-movil`.
  - El bronce compite con el color que elige el dueño (`--shop`): en el boceto hubo que forzar la barra de avance a bronce.
  - "Casi negro con un solo acento" es justamente uno de los estilos genéricos.
  - Los encabezados en mayúsculas espaciadas ("PREMIOS", "CANJEAR PREMIO") son otro rasgo genérico que señala `frontend-design`.
  - El botón principal claro sobre fondo oscuro se lee como una etiqueta y no tanto como un botón.

## 4. Mediciones de los bocetos

Medido en el navegador sobre los 9 teléfonos de los bocetos, con fórmula WCAG 2.

| Control | A | B | C |
|---|---|---|---|
| Texto: contraste mínimo (pide 4,5) | 5,34 | 6,17 | 5,98 |
| Barra de avance contra su fondo (pide 3) | 3,23 a 4,72 | 3,53 a 3,63 | 4,32 a 6,01 |
| Borde del botón Canjear (pide 3) | 3,48 | 3,75 | 3,96 |
| Controles más chicos | 44 px | 44 px | 44 px |
| Final del bloque de puntos | 310 px | 312 px | 301 px |

**Alcance:** el borde del botón Canjear se midió solo en el tema principal de cada opción, porque la Caja aparece una vez por fila.

**La barra depende del color del dueño.** A y B se midieron con el rojo por defecto (`--shop` #c8312b). En C la barra se pintó de bronce, algo que en producción no se puede fijar porque el color lo elige el dueño en Mi local. Con cualquier opción, un color elegido por el dueño puede dejar la barra por debajo de 3:1. Por eso el avance también se dice en texto ("Te faltan 40"), y el riel lleva un borde que sí cumple.

**Correcciones durante la medición:** en la primera versión había tres valores por debajo de 3:1. Se corrigieron antes de estas capturas:

- la barra de B en claro (2,46), oscureciendo el riel;
- el borde del botón y del riel en C oscuro (2,80), aclarando el borde;
- la barra de C en claro (2,66), oscureciendo el bronce de la barra. Esto último solo vale para el boceto, por lo explicado arriba.

**Sin corregir:** el borde dorado del chip "Disponible" de B en claro mide 2,32. Es decorativo: el chip tiene texto (6,17:1 o más) y fondo propio. Si se elige B, conviene oscurecerlo.

**No medido:** nombres de 40 letras, celulares reales, lectores de pantalla y la tarjeta impresa.

## 5. Recomendación

**B, Oficio.** Es la única de las tres que suma lo que pide el brief (calidez y sensación de calidad) sin tirar lo que ya distingue al producto (la franja y sus colores). Además, le da un uso concreto al color nuevo: el dorado de los premios disponibles.

**A** es la opción segura si preferís no tocar la identidad. **C** no la recomiendo: pierde la franja, choca con el color de cada barbería y cae en un estilo genérico.

**Decisión:** se eligió A. Se prioriza conservar la identidad y sus documentos por encima de la calidez que aportaba B.

## 6. Qué pasa después de elegir (plan original)

1. `DESIGN_TOKENS.md` con los valores de la opción elegida, con los mismos nombres de `tokens.css` para que el cambio sea acotado.
2. Si la elección es B o C, actualizar `docs/03` y `barber-club-ux-movil`, y planificar la tarjeta impresa (A4 en `AUDIT.md`).
3. Recién en la Etapa 4: componentes, animación, guías de uso y accesibilidad.
