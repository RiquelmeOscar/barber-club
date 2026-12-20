# Sistema de diseño de Barber Club

Documenta el rediseño visual: qué hay hoy, qué se decide y cómo se aplica.

**Estado: Etapa 1 (auditoría) terminada, pendiente de aprobación.** Todavía no hay una identidad nueva. Hasta que se apruebe, rige la actual (`docs/03-ux-pantallas-y-tarjeta.md`).

## Orden de lectura

Cada documento se crea en su etapa, para no llenarlo con supuestos.

| # | Documento | Para qué | Etapa | Estado |
|---|---|---|---|---|
| 1 | [AUDIT.md](AUDIT.md) | Estado real, problemas y restricciones | 1 | Listo |
| 2 | `REFERENCES.md` | Referencias y qué tomar de cada una | 2 | Pendiente |
| 3 | `DESIGN_BRIEF.md` | Producto, personas y objetivos | 3 | Pendiente |
| 4 | `DESIGN_DIRECTION.md` | Identidad elegida y por qué | 3 | Pendiente |
| 5 | `DESIGN_TOKENS.md` | Colores, tipografía, espacio, radios, sombras | 3 y 4 | Pendiente |
| 6 | `COMPONENT_LIBRARY.md` | Componentes, variantes y estados | 4 | Pendiente |
| 7 | `ANIMATION_GUIDELINES.md` | Movimiento y duraciones | 4 | Pendiente |
| 8 | `UX_GUIDELINES.md` | Navegación, formularios y mensajes | 4 | Pendiente |
| 9 | `ACCESSIBILITY.md` | Contraste, foco y teclado | 4 | Pendiente |
| 10 | `SCREEN_SPECIFICATIONS.md` | Cada pantalla en celular y PC | 5 | Pendiente |
| 11 | `IMPLEMENTATION_PLAN.md` | Orden, riesgos y criterios de aceptación | 5 | Pendiente |

`assets/screenshots/` guarda las capturas. Las que empiezan con `antes-` son el punto de partida. `assets/references/` y `assets/animations/` se crean cuando tengan contenido.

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

Al aprobar una identidad nueva hay que actualizar `docs/03` y `barber-club-ux-movil`, que hoy piden conservar la actual.
