# Navegación propuesta

**Estado: las 4 etapas están aprobadas e implementadas (19/12/2026).** Un cambio nuevo de estructura se confirma con el usuario antes de construirlo.

Desde 900 px, la lista y la ficha de Caja se ven lado a lado (20/12/2026).

Con el módulo Turnos (21/12/2026) la barra tiene 4 destinos para el dueño, el máximo de la guía: **Caja, Turnos, Actividad, Mi local**. El próximo módulo no entra en la barra.

## Idea

Pasar de 9 destinos a 3, ordenados por frecuencia de uso, en una barra inferior.

| Destino | Contiene | Barbero | Dueño | Soporte |
|---|---|:--:|:--:|:--:|
| **Caja** | Buscar por nombre o teléfono, anotar, sumar, canjear. Une las actuales Caja y Clientes | Sí | Sí | No |
| **Actividad** | Movimientos; el dueño puede anular | Sí | Sí | Sí |
| **Mi local** | Premios, precios, puntos, datos del local, equipo, tarjeta QR, pausa | No | Sí | Sí |

Los permisos no cambian: solo cambia dónde se encuentra cada cosa.

## Celular

```
┌──────────────────────────┐
│ Barbería A ▾      Dueño  │  encabezado de una línea, unos 56 px
├──────────────────────────┤
│ 🔍 Nombre o teléfono      │
│                          │
│ Joaquín        120 pts > │  toda la fila abre la ficha
│ Martina         50 pts > │
│ Lucas           45 pts > │
│                          │
├──────────────────────────┤
│  Caja  Actividad  Mi local│  barra inferior fija
└──────────────────────────┘
```

El título del encabezado abre un panel inferior con: cambiar de barbería (solo si hay más de una), ver como cliente y cerrar sesión.

Ficha del cliente:

```
┌──────────────────────────┐
│ ‹ Volver                 │
│ Martina                  │
│ 50 pts · 6 visitas       │
│                          │
│ Premios                  │
│ 10% de descuento [Canjear]│
│ Corte gratis   Faltan 50 │
│                          │
│ Más opciones (dueño)     │
├──────────────────────────┤
│ [ Corte realizado · +10 ]│  fijo, al alcance del pulgar
└──────────────────────────┘
```

Después de sumar: aviso con el saldo nuevo y **Atender a otro**.

## Detalles que resuelven los problemas

- **Buscador único:** si lo escrito es un teléfono completo sin resultados, ofrece **Anotar a este número**. `list_customers` ya busca por nombre y teléfono; el alta sigue necesitando el teléfono normalizado.
- **Mi local** es una lista de filas con su valor actual ("Puntos por corte · 10"). Cada fila abre una pantalla corta con su propio Guardar. `save_settings` acepta una parte: enviá solo lo que muestra la pantalla, para no pisar lo que cambió otra persona.
- **URL por sección:** `/panel/<slug>`, `/panel/<slug>/actividad`, `/panel/<slug>/local`, y la ficha en `/panel/<slug>/cliente`, con el cliente en el estado del historial. Nunca pongas el teléfono en la URL.
- **Barbero con una sola barbería:** entra directo a Caja, sin selector.
- **Varias barberías:** abre la última usada en ese celular (solo se guarda su dirección) y se cambia desde el encabezado.
- **Administrador:** tarjeta compacta con estado y un botón **Abrir como soporte**. Pausar, Archivar y Reenviar invitación están en **Más opciones**. El alta tiene su pantalla, `/admin/nueva`.

## PC, desde 900 px

Los mismos tres destinos en una columna a la izquierda. En Caja, la lista y la ficha se ven lado a lado.

## Orden sugerido

Cada etapa sirve sola y se puede revisar antes de seguir:

1. Encabezado compacto, barra inferior y URL por sección. **Hecho.**
2. Caja unificada, ficha con acción fija y **Atender a otro**. **Hecho.**
3. Mi local por partes. **Hecho.**
4. Ingreso, inicio y administración. **Hecho.**

## Metas

| Tarea | Antes de la etapa 1 | Meta |
|---|---|---|
| Destinos a la vista para el dueño | 9 | 3, más el menú del encabezado |
| Inicio del contenido | 292 px | 120 px o menos |
| Sumar un corte a un cliente conocido | 4 pasos: tocar el campo, escribir el teléfono completo, Buscar, Corte realizado | 2 o 3 toques, sin escribir si está en la lista |
| Cambiar un precio | Recorrer 3 pantallas de formulario | Mi local → Precios → Guardar |
