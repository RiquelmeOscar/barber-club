# Sistema de diseño de Barber Club

Documenta el rediseño visual: qué hay hoy, qué se decide y cómo se aplica.

**Estado: Etapas 1 a 6 terminadas. Etapa 7 (auditoría final) hecha, pendiente de aprobación** ([FINAL_AUDIT.md](FINAL_AUDIT.md)). Se eligió la dirección A, Señalética: se conserva la identidad de `docs/03-ux-pantallas-y-tarjeta.md`, ordenada y con los tokens de `DESIGN_TOKENS.md`. Quedan pendientes las pruebas en un celular real.

## Orden de lectura

Cada documento se crea en su etapa, para no llenarlo con supuestos.

| # | Documento | Para qué | Etapa | Estado |
|---|---|---|---|---|
| 1 | [AUDIT.md](AUDIT.md) | Estado real, problemas y restricciones | 1 | Listo |
| 2 | [REFERENCES.md](REFERENCES.md) | Referencias, direcciones, skills y librerías | 2 | Listo |
| 3 | [DESIGN_BRIEF.md](DESIGN_BRIEF.md) | Producto, personas y objetivos | 3 | Listo |
| 4 | [DESIGN_DIRECTION.md](DESIGN_DIRECTION.md) | Las tres opciones y la elegida (A) | 3 | Listo |
| 5 | [DESIGN_TOKENS.md](DESIGN_TOKENS.md) | Colores, tipografía, espacio, radios, sombras, movimiento | 3 y 4 | Listo |
| 6 | [COMPONENT_LIBRARY.md](COMPONENT_LIBRARY.md) | Componentes, variantes y estados | 4 | Listo |
| 7 | [ANIMATION_GUIDELINES.md](ANIMATION_GUIDELINES.md) | Movimiento y duraciones | 4 | Listo |
| 8 | [UX_GUIDELINES.md](UX_GUIDELINES.md) | Navegación, formularios y mensajes | 4 | Listo |
| 9 | [ACCESSIBILITY.md](ACCESSIBILITY.md) | Contraste, foco y teclado | 4 | Listo |
| 10 | [SCREEN_SPECIFICATIONS.md](SCREEN_SPECIFICATIONS.md) | Cada pantalla en celular y PC | 5 | Listo |
| 11 | [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) | Orden, riesgos y criterios de aceptación | 5 | Listo. Pasos 0 a 9 hechos |
| 12 | [FINAL_AUDIT.md](FINAL_AUDIT.md) | Resultado medido, pruebas y hallazgos nuevos | 7 | Listo |

`assets/screenshots/` guarda las capturas. Las de las pantallas reales se sacan con `SHOT=antes pnpm exec playwright test -c playwright.capture.config.ts` (o `SHOT=despues`), sobre la demo y con los datos de ejemplo. Las que empiezan con `antes-` son el punto de partida, las `despues-` el resultado de la Etapa 6 y las `boceto-` muestran las opciones de la Etapa 3. [comparacion.html](comparacion.html) pone cada par lado a lado. `bocetos/` tiene los bocetos en HTML estático, con sus fuentes. `assets/references/` y `assets/animations/` se crean cuando tengan contenido. Las capturas de sitios ajenos no se guardan sin aprobación, porque el repositorio está en GitHub.

## Cómo usarlo

1. **Una etapa por vez.** Cada una termina con la aprobación del responsable.
2. **Hechos e hipótesis separados.** Lo que falta se marca como pendiente, no se inventa.
3. **El código manda sobre los valores.** Los colores y medidas vigentes están en `apps/web/src/styles/tokens.css`. Si este sistema y el código difieren, se corrige en el mismo cambio.
4. **El diseño no cambia permisos ni reglas de negocio.**

## Si hay contradicciones

| Tema | Fuente |
|---|---|
| Reglas del proyecto | `CLAUDE.md` |
| Reglas de negocio | `docs/01-producto-y-reglas.md` |
| Roles y flujos actuales | skill `barber-club-manual` |
| Uso en el celular | skill `barber-club-ux-movil` |
| Identidad visual | `docs/03` hasta aprobar `DESIGN_DIRECTION.md`; después, ese documento |

La dirección elegida (A) conserva la identidad actual, así que `docs/03` y `barber-club-ux-movil` siguen vigentes. `docs/03` ya describe "los puntos primero".
