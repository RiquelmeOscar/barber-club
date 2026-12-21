# Brief de diseño

**Etapa 3. Fecha: 20/12/2026.** Todo sale de documentos existentes: `docs/01`, `docs/03`, las skills `barber-club-manual` y `barber-club-ux-movil`, y lo medido en [AUDIT.md](AUDIT.md). No se agregan pantallas, roles ni funciones. Lo que es una suposición sobre el uso real va marcado con [?].

## 1. El producto en una frase

Un club de puntos para barberías. El cliente suma por cada corte y por cada amigo que trae, y canjea los puntos por premios. Todo se usa desde el celular, sin instalar nada.

## 2. Quién lo usa y en qué situación

| Perfil | Situación real | Qué necesita en segundos |
|---|---|---|
| **Cliente** | Escanea el QR de la tarjeta plastificada del local (`docs/01`). Entra con su teléfono, sin cuenta. Probablemente lo hace esperando su turno o al pagar [?] | Cuántos puntos tiene y cuánto le falta para el próximo premio |
| **Barbero** | De pie, con una mano ocupada, entre dos clientes. Mira el celular unos segundos | Encontrar al cliente y tocar **Corte realizado** |
| **Dueño** | Lo mismo que el barbero. Además configura el local, anula movimientos y arma el equipo (`docs/01`). Lo hace con menos apuro [?] | Revisar la actividad y cambiar algo sin perderse [?] |
| **Administrador** | Opera Barber Club: crea, pausa y archiva barberías (`docs/01`). Probablemente entra pocas veces [?] | Encontrar la barbería y su estado [?] |

Soporte no es un perfil aparte: es el administrador dentro de una barbería, sin acceso a los datos de los clientes.

## 3. Objetivos medibles

| Objetivo | Medida | Hoy (`AUDIT.md`) |
|---|---|---|
| Sumar un corte rápido | Menos de 10 segundos (`docs/03`) | Sin medir con cronómetro |
| Anotar a un cliente nuevo | Menos de 30 segundos (`docs/03`) | Sin medir con cronómetro |
| El cliente ve sus puntos sin desplazarse | Los puntos, dentro de la primera pantalla a 360 × 640 | Empiezan a 448 px de 844 |
| Las tres preguntas (dónde estoy, qué hago, cómo sigo) | Respondidas en unos 3 segundos sin desplazarse | Sin medir |
| Contraste AA en claro y oscuro | 4,5:1 en texto y 3:1 en controles | Falla el texto de ejemplo de los campos (P2). La barra roja sobre campo oscuro queda justa: 3,23 contra un mínimo de 3 |
| Controles cómodos | 44 px o más, letra de 16 px o más en los campos | Cumple |
| Página del cliente liviana | No sumar peso por el diseño | 163 kB comprimidos (P5) |

## 4. Qué tiene que transmitir

El brief del proyecto pide un producto **premium, con identidad propia**. Traducido a este caso:

- **Oficio, no tecnología.** Tiene que parecer de una barbería, no un panel genérico.
- **Confianza.** Los puntos son como plata del cliente: tienen que verse claros, estables y exactos.
- **Calma rápida.** Pocas cosas por pantalla y una acción principal bien visible.
- **De cada local.** El nombre y el color del dueño se ven, pero sin romper el contraste ni la estructura.

## 5. Restricciones

- **Celular primero.** Se diseña para 360 px y se amplía. La PC no decide nada.
- **Tema claro y oscuro**, con variables CSS (`CLAUDE.md`).
- **El color del dueño (`--shop`) es solo decorativo.** No va en botones ni textos, porque no garantiza contraste.
- **Textos en español rioplatense**, con voseo.
- **No cambia reglas ni permisos.** Se conservan los pasos que protegen: permiso del cliente al anotarlo, confirmación del canje y motivo al corregir.
- **Sin librerías nuevas para empezar** (`REFERENCES.md`, sección 6).
- **La tarjeta impresa** (`lib/card.ts`) usa colores fijos sobre blanco. Si cambia la identidad, se actualiza al final (A4 en `AUDIT.md`).
- **Identidad vigente:** `docs/03` y `barber-club-ux-movil` piden conservar azul, blanco, rojo, la franja y Barlow. Cambiarla es la decisión A1, que se toma en esta etapa con los bocetos a la vista.

## 6. Fuera de alcance

Todo lo que no está en `docs/01`: niveles, cumpleaños, avisos por SMS o WhatsApp, tarjeta en Apple Wallet, turnos, reportes y pagos. El diseño no debe insinuarlos.

## 7. Cómo se decide

1. Bocetos móviles de dos pantallas clave, la página del cliente y la ficha de la Caja, en tres direcciones ([DESIGN_DIRECTION.md](DESIGN_DIRECTION.md)).
2. El responsable elige una, o pide una combinación.
3. Con la elección se escribe `DESIGN_TOKENS.md` y se actualizan `docs/03` y `barber-club-ux-movil` si la identidad cambia.
