# Design

## Context

La estética, los tokens de color, los textos de cada estado y los requisitos de accesibilidad están en `docs/03-ux-pantallas-y-tarjeta.md`. El comportamiento esperado se puede ver en `docs/reference/referencia-prototipo.html` (vista cliente).

## Goals / Non-Goals

**Goals:**
- Primera pantalla interactiva en menos de 2 segundos en un celular de gama media con 4G.
- Que ningún estado deje la pantalla en blanco.
- Que el color de marca nunca comprometa el contraste de los botones.

**Non-Goals:**
- No hay cuentas, contraseñas ni PIN del cliente en este cambio.
- No hay avisos ni notificaciones.

## Decisions

- **React con carga mínima de dependencias y estilos con variables CSS:** el bundle de esta ruta debe ser chico. Alternativa descartada: librería de componentes, por peso.
- **Teléfono recordado en `localStorage` del dispositivo, nunca en el servidor:** comodidad sin guardar datos extra. Se envuelve en `try/catch` porque puede no estar disponible.
- **Color de marca solo en elementos decorativos (franja, barra de progreso):** los botones usan los colores de acento del sistema para asegurar contraste.
- **Consultas a través de la función pública:** la vista no habla directamente con las tablas.
- **Barra de progreso hacia el próximo premio con `role="progressbar"`:** accesible y sin depender del color.

## Risks / Trade-offs

- [La vista consulta datos en vivo y puede mostrar un saldo desactualizado unos segundos] → refresco al volver a enfocar la pestaña.
- [Fuentes de Google bloqueadas o lentas] → pila de fuentes con alternativa del sistema y `font-display: swap`; considerar autoalojarlas si el piloto lo muestra necesario.
- [Texto de privacidad insuficiente] → marcarlo como borrador sujeto a revisión profesional.
