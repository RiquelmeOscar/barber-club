# Auditoría del proyecto existente

**Etapa 1. Fecha: 20/12/2026.** No se modificó código ni se instaló nada.

Cada afirmación lleva su nivel de certeza:

- **[H] Hecho:** leído en el código o medido en la aplicación en marcha.
- **[?] Hipótesis:** interpretación de diseño, sin probar con personas.

> **Foto de un proyecto en movimiento.** Otra sesión editó el código mientras se auditaba (15:53 a 15:56): agregó la vista doble de Caja en PC, el aviso de cambios sin guardar y `docs/09`. Este documento describe el estado posterior a esos cambios. Los archivos modificados se releyeron y los controles se repitieron.

## 1. Resumen

Barber Club es un **club de puntos** para barberías, no un sistema de gestión completo. El cliente suma por cortes y referidos, y canjea premios.

- La base es buena: código chico, tipado, probado y con la lógica separada de las pantallas. Se puede rediseñar sin tocar las reglas de negocio.
- La usabilidad móvil ya se trabajó: 3 destinos, acción principal al alcance del pulgar, sumar un corte en 2 toques.
- Lo que falta es **carácter visual y sistema**: hay variables de color, pero no escalas de tipografía, espacio ni movimiento.
- El mayor riesgo no es técnico: **el proyecto no tiene control de versiones**.

## 2. Stack [H]

| Área | Qué hay |
|---|---|
| Lenguaje | TypeScript 5.9 |
| Interfaz | React 19, Vite 8, React Router 8 (`createBrowserRouter`) |
| Estilos | CSS propio: `tokens.css` (45 líneas) y `app.css` (unas 160). Sin Tailwind, CSS Modules ni preprocesador |
| Librería de componentes | Ninguna |
| Íconos | 3 SVG de navegación y una flecha, escritos a mano |
| Tipografías | Barlow (400, 500, 600, 700) y Barlow Condensed (700), alojadas en el proyecto |
| Animación | Ninguna librería |
| Estado global | Solo sesión y avisos. Los datos van por `useData` y las escrituras por `useAction` (`lib/hooks.ts`) |
| Validación | `zod` y `libphonenumber-js`, compartidos en `packages/shared` |
| Servidor | Funciones SQL de Supabase. Hoy corren en local sobre PGlite (`apps/local-api`) |
| Paquetes | pnpm 10, monorepo. Node 22.18 o superior |
| Pruebas | Vitest y pgTAP. Sin Playwright, CI ni regresión visual |

Todo acceso al servidor pasa por `lib/backend.ts`. Las pantallas no conocen la base: eso protege la lógica durante el rediseño.

### Controles ejecutados

| Control | Resultado |
|---|---|
| `pnpm typecheck` y `pnpm lint` | Sin errores |
| `pnpm test` | 70 de 70 |
| Compilación | Correcta, con aviso por un archivo de más de 500 kB |

## 3. Pantallas [H]

| Dirección | Pantalla | Quién |
|---|---|---|
| `/` | Inicio, o elegir barbería | Todos |
| `/b/<slug>` | Puntos, premios, movimientos, reglas y precios | Cliente, sin cuenta |
| `/login` | Ingreso, más la demostración en local | Equipo |
| `/invitacion` | Aceptar una invitación | Invitado |
| `/privacidad` | Política, en borrador | Todos |
| `/panel/<slug>` | **Caja:** buscador y lista de clientes | Dueño, barbero |
| `…/cliente` | Ficha (sumar, canjear, corregir) o alta | Dueño, barbero |
| `…/actividad` | Últimos movimientos | Dueño, barbero, soporte |
| `…/local` | **Mi local:** índice de la configuración | Dueño, soporte |
| `…/local/precios`, `/premios`, `/puntos`, `/datos`, `/equipo` | Una pantalla por tema | Dueño, soporte |
| `…/local/pausa` | Pausar el club | Dueño |
| `/panel/<slug>`, primera vez | Asistente de 5 pasos | Dueño nuevo |
| `/tarjeta/<slug>` | Vista previa y descarga de la tarjeta QR | Dueño, soporte |
| `/admin` y `/admin/nueva` | Barberías de la plataforma y alta | Administrador |

Además hay mensajes de página completa (no existe, sin acceso, error), un menú desplegable de cuenta y un diálogo de cambios sin guardar.

**Roles:** cliente, barbero, dueño, administrador y soporte (el administrador dentro de una barbería ajena, sin datos de clientes). Los permisos reales están en las funciones SQL. Detalle en `.claude/skills/barber-club-manual/`.

### Lo que no existe

Turnos o agenda, calendarios, tablas de datos, gráficos, reportes, pagos, stock, notificaciones, fotos, logo de la barbería y perfil con cuenta para el cliente. El brief menciona calendarios, tablas y gráficos: **no corresponde diseñarlos** hasta que exista la función.

## 4. Sistema visual actual

### Componentes [H]

- **Reutilizables** (`components/`): `Hero`, `TopBar`, `Field`, `ConfirmButton`, `ReasonForm`, `Empty`, `Message`, `Loading`, `Failure`, `PageFailure`, `InviteLink`, `ToastProvider`.
- **Solo clases CSS**, sin componente: botón, tarjeta (`.panel`), lista, menú, etiqueta, barra de progreso, hoja inferior, barra de acción.

### Coherencia [H]

| Medición en `app.css` | Valor | Lectura |
|---|---|---|
| Tamaños de letra distintos | 15 | No hay escala tipográfica |
| Radios distintos | 6 | 6, 8, 9, 10, 16 y 99 px, sin variable |
| Separaciones (`gap`) distintas | 10 | No hay escala de espacio |
| Colores hexadecimales fuera de `tokens.css` | 8 | Franja, avisos, foco y textos sobre azul |
| Atributos `style` en los componentes | 19 | Parte es legítima (`--shop`, ancho de la barra) |
| Transiciones | 1 | Solo el aviso flotante. Sin estados `:hover` ni `:active` |
| Punto de corte principal | 900 px | Más uno de 600 px para filas de formulario |

El tema claro u oscuro sigue al sistema operativo. No hay selector manual.

### Pruebas en pantalla [H]

Se recorrieron 26 combinaciones de pantalla y perfil, con una base en memoria y 15 clientes inventados en Barbería A. Anchos: 360, 390 y 1280 px.

- Sin desborde horizontal.
- Ningún control medido bajó de 44 px.
- Ningún campo tiene letra menor a 16 px ni le falta etiqueta.
- El texto normal cumple contraste AA en claro y oscuro.

## 5. Problemas encontrados

### Comprobados [H]

| # | Problema | Dónde | Gravedad |
|---|---|---|---|
| P1 | En PC, Caja muestra dos barras de desplazamiento y espacio vacío abajo: la página mide 1111 px en vez de 832. La causa es el texto para lectores de pantalla (`.sr-only`), que se sale de la lista con desplazamiento propio | `app.css`, `.duo` | Media. Llegó con la vista doble |
| P2 | El texto de ejemplo de los campos no llega a AA (4,5): 4,3 en claro y 3,8 en oscuro. Usa el gris por defecto del navegador | Todos los campos | Media |
| P3 | Al abrir la ficha de un cliente en el celular, el foco se pierde y vuelve al inicio del documento. No hay manejo del foco al cambiar de pantalla | Panel | Media, para teclado y lectores |
| P4 | Los mensajes de página completa no tienen encabezado (`h1`) | `Message`, `Empty` | Baja |
| P5 | La página del cliente descarga 163 kB comprimidos de JavaScript, sin tipografías. Incluye React, el router, `zod` y `libphonenumber-js` | Archivo principal | Media: es la que abre el QR con datos móviles |

### Oportunidades de diseño

Los datos son medidos; que mejoren la experiencia es hipótesis [?].

| # | Oportunidad | Dato de partida |
|---|---|---|
| O1 | **Cliente que vuelve:** mostrar primero los puntos, no el formulario | El teléfono ya se recuerda, pero los puntos empiezan a 448 px de 844, debajo de dos botones |
| O2 | **Puntos como momento principal:** es la pantalla con más potencial de marca | Hoy es un número, una barra y listas con el mismo peso |
| O3 | **Actividad:** bajar el peso de **Anular** en el celular | Se repite en cada fila de corte, en un renglón aparte. Con los mismos datos, el dueño recorre 3,3 pantallas y el barbero 1,9 |
| O4 | **Respuesta al sumar y canjear:** hacerla sentir | El saldo cambia de golpe; solo aparece un aviso |
| O5 | **Jerarquía:** salir de la tarjeta blanca repetida | Casi todo vive en el mismo `.panel` |
| O6 | **PC:** usar mejor el ancho en Actividad y Mi local | Son la misma lista móvil, estirada |
| O7 | **Carga:** siluetas en vez de texto | Solo se lee "Cargando…" |
| O8 | **Premios y precios:** formularios más compactos | Tres campos apilados por premio en el celular |
| O9 | **Asistente y tarjeta:** mostrar cómo queda la marca al elegir el color | El dueño elige el color sin ver el resultado |

## 6. Restricciones para el rediseño [H]

1. **Celular primero.** Condición excluyente, definida en `barber-club-ux-movil`.
2. **Claro y oscuro obligatorios, contraste AA y controles de 44 px** (`CLAUDE.md`, regla 9).
3. **Muchas barberías, un color por cada una.** `--shop` lo elige el dueño: es decorativo y no garantiza contraste.
4. **La tarjeta impresa es aparte.** Se dibuja en un canvas (`lib/card.ts`), con colores propios y Barlow por nombre. Cambiar la tipografía de la web no la cambia.
5. **Pasos que no se quitan:** permiso del cliente, confirmación del canje y motivo al corregir.
6. **Presupuesto de peso.** Cualquier librería de animación no debería cargarse en la página del cliente sin medirla.
7. **Textos** en español rioplatense; código y comentarios en inglés.

## 7. Riesgos

| Riesgo | Nivel | Cómo reducirlo |
|---|---|---|
| **Historial recién iniciado:** desde el 20/12 hay Git (`main`, un solo commit en GitHub) | Bajo | Un commit por etapa o arreglo, para poder volver atrás |
| **Dos sesiones sobre la misma carpeta:** ya pasó hoy | Alto | Una sola sesión escribe código por vez |
| **Sin pruebas de interfaz:** las 70 actuales no detectan un botón roto | Alto | Playwright en los recorridos críticos, antes de la Etapa 6 |
| **CSS global:** cambiar `.panel` o `.btn` afecta a todas las pantallas | Medio | Primero los fundamentos, después pantalla por pantalla |
| **Transparencias y desenfoque** lentos en celulares modestos [?] | Medio | Usarlos poco y probar en un equipo real |
| **Incorporar componentes ajenos:** Aceternity, Magic UI y shadcn/ui requieren Tailwind, que acá no existe [H, confirmado en la Etapa 2: ver `REFERENCES.md`] | Medio | Adaptar ideas y no código |
| **Todavía sin producción:** faltan Supabase, emails y Turnstile (`docs/09`) | Medio | Evitar que el rediseño los bloquee |

## 8. Decisiones abiertas

| # | Decisión | Recomendación |
|---|---|---|
| A1 | **Identidad.** El brief propone carbón, bronce y madera. `docs/03` y `barber-club-ux-movil` piden conservar azul, blanco, rojo, la franja y Barlow. Se contradicen | Decidirlo en la Etapa 3, con opciones a la vista. Después, actualizar esos documentos |
| A2 | **Tema principal.** Una estética "Dark Luxury" necesita también una versión clara | Diseñar las dos a la vez |
| A3 | **Marca propia o de cada barbería** en la página del cliente | Estructura de Barber Club, acento de la barbería |
| A4 | **Tarjeta impresa:** ¿entra en el rediseño? | Sí, al final y antes de imprimir la primera |
| A5 | **Tailwind u otra base de estilos** | No. El CSS actual es chico y alcanza con ampliar las variables |

## 9. Próximos pasos

1. Aprobar esta auditoría.
2. ~~Iniciar Git.~~ Hecho el 20/12 por otra sesión: `main` publicado en GitHub. Después de esta auditoría, el commit `ca06ee6` (20/12, 18:24) agregó una demostración pública en GitHub Pages con la base en el navegador y tocó 26 archivos, entre ellos `backend.ts`, `ui.tsx`, `Login.tsx` y `vite.config.ts`. Hay que volver a medir antes de la Etapa 6, sobre todo el peso de la página del cliente (P5).
3. Etapa 2: investigar referencias y elegir entre 3 y 5, enfocadas en fidelización, caja móvil y ficha de cliente.
4. Resolver P1 a P4 por separado: son arreglos chicos que no dependen de la nueva identidad.

## 10. Alcance y límites

**Cómo se probó:** navegador de escritorio con tamaños simulados. La base en memoria no tocó los datos de `.local/`.

**Se vieron también** los estados en pausa, sin conexión, cliente no anotado y carga inicial del asistente (paso 1).

**No se probó:**

- Celulares reales, teclado en pantalla ni lectores de pantalla.
- Recorrido completo solo con teclado.
- Pasos 2 a 5 del asistente, límite de consultas y el control "Soy una persona".
- Listas con cientos de clientes o barberías.
- Contraste de botones deshabilitados. El del progreso depende del color de cada barbería.
- Herramientas formales como axe o Lighthouse.

**Capturas de partida:** `assets/screenshots/antes-*.jpg`, para comparar en la Etapa 7.
