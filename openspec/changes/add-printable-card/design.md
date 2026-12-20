# Design

## Context

El diseño de la tarjeta (medidas en unidades `u` = ancho / 100, colores, zonas) está en `docs/03-ux-pantallas-y-tarjeta.md`. El prototipo implementa un `drawCard` sobre canvas en `docs/reference/referencia-prototipo.html` que se toma como punto de partida.

## Goals / Non-Goals

**Goals:**
- Que el QR de la tarjeta se lea siempre a 30 a 40 cm con luz normal o baja.
- Que la misma función genere la vista previa y el archivo final, sin diferencias.
- Que se pueda probar de forma automática, incluida la lectura del QR.

**Non-Goals:**
- No se genera PDF en este cambio (mejora M5 del roadmap).
- No se imprime ni se plastifica desde el sistema.

## Decisions

- **Dibujo en canvas con una función pura que recibe el ancho:** la vista previa y el PNG final usan el mismo código a distinta escala. Alternativa descartada: HTML a imagen (html2canvas), por variaciones de render entre navegadores.
- **Corrección de errores nivel Q y margen blanco de 3u:** tolera el desgaste y los reflejos del plastificado.
- **Fondo siempre blanco y colores fijos de impresión:** la tarjeta no cambia con el tema oscuro del sitio.
- **El color del texto de la píldora se elige por luminancia del color de marca:** asegura contraste con colores claros u oscuros.
- **Dominio desde configuración (`VITE_APP_BASE_URL`):** elimina el paso manual de pegar el link y los QR rotos del prototipo.
- **Descarga mediante un `Blob` y un enlace de descarga del navegador.**

## Risks / Trade-offs

- [Fuentes aún no cargadas al dibujar] → esperar `document.fonts.load` con un tope de tiempo y usar alternativas del sistema.
- [Nombres o listas muy largos rompen el diseño] → reducción de tamaño de texto hasta el 50 % y corte con puntos suspensivos; límite de 4 premios y 4 servicios.
- [Impresoras que recortan bordes] → mantener 5u de margen interno en todo el contenido.
