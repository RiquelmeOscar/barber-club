# Diagnóstico actual

Medido el 19/12/2026 a 390 × 844 con los datos de ejemplo, después de las 4 etapas de la navegación. Si el código cambió, volvé a medir y actualizá este archivo: borrá lo resuelto.

## Mediciones

| Qué | Primera versión | Ahora |
|---|---|---|
| Alto del encabezado del panel | 167 px | 62 px |
| Dónde empieza el primer campo de Caja | 292 px (35 %) | 122 px (14 %) |
| Destinos a la vista para un dueño | 9 | 3, más el menú del encabezado |
| Destinos a la vista para un barbero | 6 | 2, más el menú del encabezado |
| Configuración | 3,2 pantallas, 19 campos, Guardar al final | Cuatro pantallas de 1 a 1,2 de alto, Guardar siempre visible |
| Sumar un corte a un cliente de la lista | 4 pasos, escribiendo el teléfono | 2 toques |
| Botones a la vista por barbería en `/admin` | Hasta 4 | 1, más **Más opciones** |
| `/login` con los usuarios de ejemplo | Lista única | 1 pantalla, por barbería |

**Corte realizado** ocupa de 714 a 774 px, justo sobre la barra.

Ya resuelto: buscador doble, acción principal lejos del pulgar, falta de un "siguiente", destinos con el mismo peso, rol y barbería poco visibles, cambio de barbería, navegación lejos del pulgar, direcciones por sección, enlace angosto, ingreso mezclado con la demostración, exceso de acciones en administración, lista y ficha de a una en PC, y pérdida de cambios al salir de Mi local.

## Problemas pendientes, por prioridad

La causa de cada uno es una hipótesis hasta probarla con personas.

### 1. La pantalla del cliente descarga unos 160 kB de código
Comprimido, sin contar tipografías. Medilo con datos móviles cuando esté en línea, antes de sumar librerías.

### 2. Administración con muchas barberías
La lista no tiene buscador. Con unas pocas no hace falta; revisalo cuando pase de unas 15.

## Lo que ya funciona y conviene conservar

- La pantalla del cliente: una pregunta, un botón, un número grande.
- **Corte realizado** como botón ancho.
- La confirmación del canje en dos toques.
- Los avisos con el resultado y el nombre.
- El asistente en pasos cortos para el dueño nuevo.
