# Pautas de animación

**Etapa 4. Fecha: 21/12/2026.**

**Hoy:** la aplicación tiene una sola transición, la del aviso flotante (0,2 s), que se apaga con `prefers-reduced-motion`. No tiene estados `:hover` ni `:active`, y no usa librerías de animación.

## 1. Principios

1. **El movimiento responde a la persona.** Se anima lo que alguien acaba de hacer, como tocar, confirmar, abrir o sumar, para mostrar qué cambió. No se anima al cargar la página ni para decorar.
2. **Un momento por acción.** Si una acción mueve tres cosas a la vez, sobran dos.
3. **Corto.** Quien usa la Caja tiene segundos entre dos clientes. Ninguna animación lo hace esperar: la acción ya terminó cuando la animación empieza.
4. **Sin librerías.** Alcanza con CSS (`transition`, `@keyframes`) y, si hiciera falta, la Web Animations API del navegador. Motion queda en reserva, solo para el panel y si aparece un caso que CSS no resuelva (`REFERENCES.md`, sección 6).
5. **Reducir es apagar.** Con `prefers-reduced-motion: reduce`, todo cambia al instante. La información nunca depende de ver la animación.

## 2. Tokens

Definidos en `DESIGN_TOKENS.md`:

| Token | Valor | Para qué |
|---|---|---|
| `--dur-fast` | 120 ms | Respuesta al toque: presionar, armar, cambiar de color |
| `--dur` | 200 ms | Entrar y salir: aviso flotante, hojas |
| `--ease` | cubic-bezier(0.2, 0, 0, 1) | Una sola curva: arranca rápido y frena suave |

**No hay duraciones mayores a 200 ms**, salvo el resaltado del saldo (sección 3), que dura 600 ms pero no bloquea nada.

## 3. Qué se anima

| Momento | Elemento | Animación | Duración | Estado |
|---|---|---|---|---|
| Aviso flotante | `.toast` | Aparece y sube 20 px. Se va al revés | `--dur` | Hoy (0,2 s). Pasa a tokens |
| Tocar un botón | `.btn:active` | Se achica a 0,98 | `--dur-fast` | Etapa 6 |
| Pasar el puntero (solo PC) | `.btn.ghost`, `.menu a` | El fondo pasa a `--hover`. El botón principal no cambia de color. Solo con `@media (hover: hover)` | `--dur-fast` | Etapa 6 |
| Armar la confirmación | `ConfirmButton` | El fondo pasa al color armado | `--dur-fast` | Etapa 6 (hoy cambia sin transición) |
| Abrir una hoja | `.sheet` | En el celular sube desde abajo; en PC aparece. El fondo oscurece. Solo al abrir, con `@starting-style`; al cerrar desaparece al instante, para no sumar código | `--dur` | Etapa 6 (hoy aparece de golpe) |
| Sumar o canjear | Saldo en la ficha (`.cust-top .pts`) | El número nuevo aparece sobre `--ok-wash`, que se desvanece | 600 ms | Etapa 6 |
| Avance hacia el premio | `.bar > i` | El ancho pasa del valor viejo al nuevo | `--dur` | Etapa 6 |

**Resaltado del saldo:** confirma con la vista lo que el aviso flotante dice con texto ("+10 pts para Lucas"). El número **no cuenta** de 110 a 120: cambia al instante y se resalta. Así nadie lee un valor intermedio equivocado.

## 4. Qué no se anima

- **Al cargar una pantalla:** nada entra deslizándose ni aparece en cascada.
- **Listas:** las filas de clientes, movimientos y premios no se animan al aparecer, filtrar ni reordenar.
- **Navegación entre secciones:** sin transiciones de página. Cambiar de sección tiene que sentirse instantáneo.
- **Esperas:** sin animaciones de carga largas, que hacen parecer lento algo rápido. "Cargando…" en texto alcanza. Si una espera supera los 400 ms de forma habitual, se revisa en la Etapa 5.
- **La franja de barbero:** queda quieta. Un poste girando distrae en la Caja.
- **Texto en movimiento constante**, como la frase en bucle de Hagi's (`REFERENCES.md`, R4).

## 5. Rendimiento

- Animar solo `transform` y `opacity` cuando se pueda.
- Dos excepciones aceptadas, por ser pocas y cortas:
  - `background-color` en botones y en el resaltado del saldo;
  - `width` en la barra de avance.
- Sin `backdrop-filter` ni desenfoques: cuestan en celulares modestos (`AUDIT.md`, riesgos).
- Probar en un celular real de gama baja antes de dar por buena una animación nueva. Pendiente: hoy solo se probó en un navegador de escritorio con tamaño de celular.

## 6. Implementación (Etapa 6)

```css
/* tokens.css */
:root {
  --dur-fast: 120ms;
  --dur: 200ms;
  --ease: cubic-bezier(0.2, 0, 0, 1);
}
@media (prefers-reduced-motion: reduce) {
  :root { --dur-fast: 0ms; --dur: 0ms; }
}
```

Los `@keyframes`, como el del resaltado del saldo, también se apagan en el mismo bloque `prefers-reduced-motion` con `animation: none`.

## 7. Verificación

- [x] Con la animación desactivada en el sistema, toda la información sigue visible y nada queda a mitad de camino.
- [x] Sumar un corte sigue tardando lo mismo: la animación no demora el siguiente toque.
- [x] Ninguna animación dura más de 200 ms, salvo el resaltado del saldo.
- [ ] Probado en un celular real (pendiente).
