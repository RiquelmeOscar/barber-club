# Investigación visual

**Etapa 2. Fecha: 20/12/2026.** No se instaló nada ni se modificó código. Se leyeron páginas públicas con el navegador, sin iniciar sesión y sin aceptar avisos de cookies.

Marcas: **[H]** hecho comprobado, **[?]** hipótesis o dato sin verificar. **Pendiente** quiere decir que no se pudo revisar.

## 1. Resumen

- **Las bibliotecas de pantallas del brief están cerradas.** Mobbin, Pttrns, ScreensDesign y Page Flows piden cuenta o pago para ver las pantallas. Ninguna se inspeccionó y no se usa como referencia.
- **Se eligieron 4 referencias.** Tres de producto: tarjeta de fidelidad de Apple Wallet, caja de Square y premios de Starbucks. Una de estética: Hagi's, una barbería premiada en Awwwards. Solo Hagi's se vio en pantalla. De las otras tres se leyó el texto.
- **Ninguna de las 4 direcciones del brief está libre de riesgo.** Tres se parecen a los estilos genéricos que la skill `frontend-design` señala como típicos de una interfaz hecha por IA. Para "Futuristic Glass" no se encontró ninguna referencia útil.
- **No hace falta ninguna librería para empezar.** shadcn/ui, Magic UI y Aceternity exigen Tailwind. Rive necesita además un archivo WebAssembly de 2,3 MB sin comprimir, más que toda la página del cliente. Lottie sumaría unos 75 kB, casi la mitad de esa página. Las transiciones de CSS cubren lo que pide el producto.
- **No se recomienda instalar ninguna skill.** `frontend-design` y `web-design-guidelines` sirven como lectura. `ui-ux-pro-max` escribe en la misma carpeta `design-system/` y trae cientos de scripts que no se revisaron.

## 2. Fuentes revisadas

| Fuente | Estado | Qué se vio |
|---|---|---|
| mobbin.com | **Cerrada** [H] | Redirige a la portada y pide cuenta |
| pttrns.com | **Cerrada** [H] | Pide crear una cuenta gratuita |
| screensdesign.com | **Cerrada** [H] | Solo la portada. Las grabaciones son pagas |
| pageflows.com | **Cerrada** [H] | La búsqueda "loyalty" lista un flujo de Curve, pero cada pantalla dice "Sign up to unlock" |
| awwwards.com | Abierta [H] | Fichas de Hagi's Barbershop y Blind Barber. Las imágenes de Blind Barber no cargaron: solo se leyó su paleta (#000, #9C9C9C, #fff) |
| godly.website | Redirige [H] | Lleva a recent.design, un muro general sin búsqueda por rubro |
| appmotion.design, rive.app, lottiefiles.com, 21st.dev, ui.aceternity.com (ejemplos), magicui.design (ejemplos) | **Pendiente** | No se revisaron sus ejemplos. Rive, Lottie, Aceternity y Magic UI se evaluaron solo como librerías (sección 6) |
| motion.dev, gsap.com | Abierta [H] | Documentación técnica y licencia (sección 6) |
| skills.sh | Abierta [H] | Ranking de instalaciones (sección 5) |
| ui-ux-pro-max.com, uupm.cc | **Pendiente** | No se visitó. La skill se evaluó desde su repositorio |

**Capturas.** Se tomó una captura de Hagi's a 375 × 812, pero no se guardó en el repositorio: es material de terceros y el repositorio está en GitHub. Si querés conservar capturas de referencias, conviene guardarlas fuera del repositorio o confirmar que pueden subirse.

## 3. Referencias elegidas

Criterios del brief: calidad visual, usabilidad, navegación, jerarquía, tipografía, colores, componentes, transiciones, microinteracciones, celular y facilidad real de replicar. Cuando una referencia se leyó como texto, los criterios visuales quedan como "no evaluable".

### R1. Tarjeta de fidelidad de Apple Wallet

- **URL:** <https://developer.apple.com/design/human-interface-guidelines/wallet>
- **Cómo se vio:** texto completo de la guía [H]. No se vieron las imágenes de ejemplo.
- **Qué dice:**
  - El tipo "store card" es para tarjetas de puntos. Si hay saldo, se muestra.
  - El encabezado lleva lo esencial y sigue visible aunque la tarjeta esté plegada.
  - El frente debe estar despejado. Lo que se usa poco va en una hoja aparte.
  - No hay que copiar el aspecto de la tarjeta física: el pase tiene que ser simple y reconocible por sus colores e imágenes.
  - Hay que asegurar contraste entre el texto y el fondo, también sobre imágenes.
- **Qué adaptar:** la jerarquía de la página del cliente. Hoy los puntos empiezan a 448 px de 844, debajo de dos botones (O1 en `AUDIT.md`). La guía propone lo contrario: el saldo primero y en grande, el avance debajo, y los detalles en un segundo nivel.
- **Fuera de alcance:** agregar la tarjeta a Apple Wallet. No existe en `docs/01` y exigiría certificados de Apple y un servidor de pases.
- **Criterios:** jerarquía y uso en celular, evaluados. Tipografía, colores y transiciones, no evaluables.

### R2. Caja de Square Loyalty

- **URL:** <https://squareup.com/us/en/software/loyalty> y <https://squareup.com/help/us/en/article/5347>
- **Cómo se vio:** texto de la página comercial y de la ayuda [H]. No se vieron pantallas de la caja.
- **Qué dice:**
  - El cliente se identifica con su teléfono, y siempre con el mismo, sin importar cómo pague.
  - Para canjear, el vendedor busca por nombre o teléfono y toca "Redeem".
  - El cliente puede consultar su saldo con su teléfono.
- **Qué adaptar:** confirma el modelo que ya usa Barber Club (teléfono como identificador, búsqueda y luego canje). Sirve como vara para contar toques: buscar, elegir y canjear. En la Etapa 5 conviene comparar ese número con el de la Caja actual.
- **Fuera de alcance:** SMS automáticos, niveles VIP, promociones con puntos extra e integración con pagos. Nada de eso está en `docs/01`.
- **Criterios:** flujo y navegación, evaluados por texto. Lo visual, no evaluable.

### R3. Premios de Starbucks Rewards

- **URL:** <https://www.starbucks.com/rewards>
- **Cómo se vio:** texto completo a 375 px [H]. El aviso de cookies tapaba la pantalla y no se aceptó.
- **Qué muestra:** una escalera de premios por costo (25, 60, 100, 200, 300 y 400 estrellas), cada uno con lo que se obtiene. Explica el programa en tres pasos: sumar, canjear y desbloquear.
- **Qué adaptar:** Barber Club ya calcula el avance. La página del cliente muestra una barra hacia el próximo premio y un "Faltan N" en cada uno (`Customer.tsx`, líneas 43 a 64) [H]. No falta la función, falta presentarla mejor: el próximo premio como protagonista, y el resto como una lista ordenada por costo.
- **Fuera de alcance:** niveles por estrellas anuales, regalo de cumpleaños, puntos por monto gastado y alianzas. Requerirían cambiar reglas de negocio.
- **Criterios:** jerarquía y contenido, evaluados. Lo visual, no evaluable.

### R4. Hagi's Barbershop (estética)

- **URL:** <https://www.awwwards.com/sites/hagisbarbershop> (sitio del día, 7,68/10). El sitio original redirige a <https://hagisbarbering.com/>.
- **Cómo se vio:** en pantalla a 375 × 812 [H], con los estilos calculados por el navegador.
- **Qué muestra:**
  - Fondo casi negro (#151515, medido) y zonas crema. El crema #FFFDED se midió como color de texto; el del fondo no se midió.
  - Títulos en mayúsculas con una serif de alto contraste (Roxborough) y texto en sans (GT, Avenir).
  - Una frase que se desplaza en bucle y fotos del local y de los barberos.
  - Paleta reducida a dos colores: el carácter sale de la tipografía y la fotografía, no del color.
- **Qué adaptar:**
  - La idea de que la tipografía y el material del oficio dan el lujo, no los efectos.
  - Un blanco cálido en lugar de blanco puro, para el tema claro.
  - Pocos colores. Este punto es compatible con la identidad actual.
- **Qué no adaptar:**
  - Las fuentes: GT y Roxborough son comerciales [?].
  - La frase en movimiento constante: es decoración y distrae en una caja.
  - La estructura de página comercial: Barber Club es una herramienta, no un sitio de presentación.
- **Criterios:**
  - Calidad visual y tipografía: altas.
  - Usabilidad en una caja: no aplica, porque es un sitio comercial.
  - Facilidad de replicar: media, porque depende de buena fotografía que el producto no tiene.

### Referencia técnica: números animados

<https://motion.dev/docs/react-animate-number> [H]. Muestra un contador que anima el cambio de valor, útil para "+10 pts". Es parte de Motion+, que es pago. El mismo efecto se puede lograr con CSS y unas líneas de código propio (ver sección 6).

## 4. Comparación de direcciones estéticas

La skill `frontend-design` de Anthropic (sección 5) lista estilos que hoy delatan una interfaz generada por IA:

- fondo crema con serif y acento terracota;
- casi negro con un único acento brillante;
- estilo diario con líneas finas y sin bordes redondeados;
- todo en tarjetas iguales con la misma sombra y gradientes decorativos.

Se usa como alerta, no como prohibición.

| Criterio | Actual (azul, blanco, rojo, franja, Barlow) | Dark Luxury | Modern SaaS | Editorial / Brutalist | Futuristic Glass |
|---|---|---|---|---|---|
| Relación con el oficio | Alta: colores del poste de barbero | Alta: madera, bronce, cuero | Baja: genérica | Media | Baja |
| Celular al sol, con una mano | Buena con tema claro | Débil si solo es oscura | Buena | Buena | Débil: transparencias con poco contraste [?] |
| Claro y oscuro (`CLAUDE.md` exige ambos) | Ya existen | Hay que diseñar un claro que no pierda el carácter | Fácil | Fácil | Difícil |
| Contraste AA | Cumple en texto normal. Falla el texto de ejemplo de los campos (P2). La barra roja sobre campo oscuro queda justa: 3,23 (`AUDIT.md`) | Riesgo con bronce sobre carbón [?] | Fácil | Fácil | Riesgo alto |
| Cercanía a estilos genéricos de IA | Baja | **Alta:** casi negro con un solo acento | **Alta:** tarjetas iguales | **Alta:** líneas finas, sin radios | Media |
| Choque con `docs/03` y `barber-club-ux-movil` | Ninguno | **Total:** piden conservar azul, blanco, rojo | Parcial | Parcial | Total |
| Costo con el CSS actual | Nulo | Medio: nuevas variables | Bajo | Bajo | Alto: desenfoque y capas |
| Peso en la página del cliente | Nulo | Nulo | Nulo | Nulo | Bajo, pero con costo de GPU [?] |
| Referencia vista en esta etapa | Capturas `antes-` | Hagi's (parcial: es crema y negro, no bronce) | Ninguna | Hagi's (tipografía) | **Ninguna** |

**Lectura:**

1. La propuesta inicial del brief (Dark Luxury + Modern SaaS + toques editoriales) suma tres de los estilos genéricos. No la descarta, pero obliga a elegir rasgos concretos y no los paquetes completos.
2. El activo más propio que ya tiene el producto es la franja de barbero y sus tres colores. Es lo único que ninguna otra app de puntos tiene.
3. Hay un camino intermedio para mostrar en la Etapa 3: conservar la franja y los tres colores como acentos, sumar materiales del oficio (un blanco cálido, un carbón cálido, quizás bronce solo en los premios) y dar más peso a la tipografía condensada.
4. La contradicción A1 de `AUDIT.md` sigue abierta: decidirla requiere ver opciones.

## 5. Skills evaluadas

Ninguna se instaló. Se leyeron los archivos originales en GitHub.

| | frontend-design | web-design-guidelines | ui-ux-pro-max |
|---|---|---|---|
| Repositorio original | `anthropics/skills`, `skills/frontend-design` [H] | `vercel-labs/agent-skills`, `skills/web-design-guidelines` [H] | `nextlevelbuilder/ui-ux-pro-max-skill` [H] |
| Mantenedor | Anthropic | Vercel Labs | Organización nextlevelbuilder |
| Licencia | Apache 2.0 (`LICENSE.txt` leído) [H] | GitHub no detecta licencia en el repositorio [H] | MIT [H] |
| Contenido | Un `SKILL.md` de 9,4 kB. Sin scripts [H] | `SKILL.md` y una lista de reglas fija (8 kB). Declara una huella SHA-256, que no se recalculó [H] | `SKILL.md` de 18,6 kB, datos en CSV (incluye 747 kB de fuentes de Google) y 5 scripts de Python. El repositorio trae otras skills: 244 scripts en total [H] |
| Dependencias | Ninguna | Ninguna | Python 3. En esta PC solo hay los accesos directos de Microsoft Store [?] |
| Permisos y efectos | Solo instrucciones | Solo lectura: revisa archivos e informa | Lee CSV y, con `--persist`, escribe `design-system/<proyecto>/` en la carpeta actual [H]. La vista previa carga fuentes desde Google [H] |
| Red | No | No: pide explícitamente no buscar reglas en la red [H] | `core.py`, `design_system.py` y `preview.py` no se conectan a la red [H]. Los otros 241 scripts no se revisaron |
| Aporte | Método para no caer en lo genérico. Pide planificar paleta, tipografía y diseño antes de escribir código | Lista de controles: accesibilidad, foco, formularios, áreas seguras, tema oscuro | Base de datos de estilos y paletas, y generador de sistemas de diseño |
| Desventajas | Es opinión, no reglas verificables. Empuja a "tomar riesgo estético", lo que choca con la regla de conservar la identidad | Algunas reglas están escritas para Tailwind (`focus-visible:ring-*`) | Escribiría en nuestra carpeta `design-system/`. Duplicaría las skills del proyecto. Tuvo cambios hoy mismo: si algún día se usa, fijar una versión |
| Popularidad | 1,3 millones de instalaciones en skills.sh [H] | 1,0 millones [H] | 166.026 estrellas en GitHub [H] |

**La popularidad no es un dato de seguridad.** `ui-ux-pro-max` es la más popular y también la que más ejecuta y la que menos se revisó.

**Recomendación:**

- **No instalar ninguna por ahora.** El proyecto ya tiene `barber-club-ux-movil`, que es más específica.
- Usar el texto de `frontend-design` como criterio en la Etapa 3. Ya se usó en la sección 4.
- Considerar `web-design-guidelines` para la auditoría final (Etapa 7). Si se instala, fijar la versión.
- Descartar `ui-ux-pro-max`: escribe en nuestra carpeta, depende de Python y trae código que no se revisó.

## 6. Librerías evaluadas

Contexto (`AUDIT.md`, P5): la página del cliente ya descarga **163 kB comprimidos** de JavaScript. Las transiciones de CSS y la Web Animations API del navegador **no suman peso**.

| Librería | Versión y licencia | Peso | Requisitos | Encaje | Recomendación |
|---|---|---|---|---|---|
| **Motion** | 15.0.3, MIT [H] | Bundlephobia mide 70 kB comprimidos, pero según su documentación cuesta unos 33 kB al cargar, 5 kB con `LazyMotion` y 3,3 kB la versión mínima [H] | React | Bueno para animar listas y transiciones entre secciones | **Postergar.** Usarla solo si CSS no alcanza, y fuera de la página del cliente |
| **GSAP** | 3.15.1. Licencia propia de Webflow, gratuita pero no de código abierto [H] | 26,8 kB [H] | Ninguno | Pensada para animaciones largas y sitios comerciales | **No.** Repite lo que hace Motion y tiene una licencia más restrictiva |
| **Rive** | Runtime 2.61.0, MIT [H] | 94 kB comprimidos de JavaScript, más un archivo WebAssembly de 2,3 MB sin comprimir (tamaño comprimido sin medir), que por defecto se descarga de unpkg o jsDelivr [H] | Diseñar en el editor de Rive (requiere cuenta [?]) | Animaciones ilustradas e interactivas | **No.** Solo el WebAssembly supera toda la página del cliente, y depende de un servidor externo |
| **Lottie** | lottie-web 5.13.0 y dotlottie-web 0.84.0, MIT [H] | 75 kB, lottie-web [H] | Archivos exportados desde After Effects o LottieFiles | Ilustraciones animadas | **No.** El producto no tiene ilustraciones que animar |
| **Lucide** | 1.94.0, ISC [H] | El paquete completo pesa 220 kB, pero se importa ícono por ícono, a menos de 1 kB cada uno [?] | React | La navegación ya usa íconos SVG propios en `Shell.tsx` [H] | **Opcional.** Solo si la Etapa 4 necesita muchos íconos nuevos |
| **shadcn/ui** | CLI 4.24.1, MIT [H] | Depende del componente | **Tailwind 4**, reemplazar el CSS de entrada, editar `tsconfig` y `vite.config` [H] | Contradice A5 y "no sobrescribir configuraciones" | **No** |
| **Magic UI** | No verificada | Sin medir | Mismo proceso que shadcn/ui [H] y Motion [?] | Efectos de sitio comercial | **No** |
| **Aceternity UI** | Licencia propia, con componentes pagos (Pro) [H] | Sin medir | Tailwind [H] | Efectos de sitio comercial | **No** |

**Recomendación:** empezar con CSS (transiciones, `@keyframes`, `prefers-reduced-motion`) y la Web Animations API. Agregar Motion solo si en la Etapa 4 aparece una animación que CSS no pueda resolver. En ese caso, cargarla en el panel y no en la página del cliente.

## 7. Pendientes

- Ejemplos de appmotion.design, rive.app, lottiefiles.com, 21st.dev, Aceternity y Magic UI.
- Referencias de Modern SaaS y de Futuristic Glass: no se encontró ninguna útil para este producto.
- Pantallas reales de cajas de fidelidad. Las bibliotecas que las tienen requieren cuenta: si tenés acceso a Mobbin o Page Flows, se pueden revisar.
- Licencia de Magic UI y peso real de Lucide en este proyecto.
- Si `python` funciona en esta PC (no se ejecutó).

## 8. Decisiones para la Etapa 3

1. **Qué direcciones bocetar.** Propuesta: tres bocetos móviles de la página del cliente y de la Caja:
   - la identidad actual pulida;
   - el camino intermedio de la sección 4;
   - un Dark Luxury puro, para comparar.
2. **A1, la identidad.** Se decide después de ver los bocetos. Si cambia, se actualizan `docs/03` y `barber-club-ux-movil`.
3. **Capturas de terceros.** Decidir si se guardan en el repositorio.
