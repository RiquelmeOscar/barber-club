# Spec Delta

## Purpose

Da al equipo las herramientas del día a día: buscar clientes, anotarlos, sumar cortes, canjear premios y revisar la actividad, de forma rápida y a prueba de errores.

## ADDED Requirements

### Requirement: Buscador único de clientes
El sistema SHALL ofrecer en Caja un solo buscador, por nombre o por teléfono escrito de cualquier forma válida, y SHALL abrir desde el resultado la ficha con nombre, teléfono, visitas y saldo.

#### Scenario: Cliente existente
- **WHEN** un miembro toca a un cliente de la lista
- **THEN** ve el nombre, las visitas, el saldo y las acciones disponibles

#### Scenario: Cliente nuevo
- **WHEN** un miembro escribe un teléfono completo que no está anotado y toca "Anotar a" ese número
- **THEN** ve el formulario de alta con nombre, invitador opcional y la casilla de consentimiento

#### Scenario: Sin resultados y sin teléfono completo
- **WHEN** lo escrito no coincide con nadie y no es un teléfono válido
- **THEN** se explica que para anotar a alguien hace falta su teléfono completo

### Requirement: Acción principal al alcance del pulgar
El sistema SHALL mantener visible en el celular la acción principal de la ficha y SHALL ofrecer "Atender a otro" después de registrar un corte.

#### Scenario: Corte registrado
- **WHEN** un miembro registra un corte
- **THEN** ve el saldo nuevo y "Atender a otro", que vuelve al buscador vacío

#### Scenario: Doble toque sobre el botón reemplazado
- **WHEN** el segundo toque de un doble toque cae sobre "Atender a otro"
- **THEN** la ficha sigue abierta

### Requirement: Alta con consentimiento
El sistema SHALL requerir marcar la casilla de consentimiento antes de permitir anotar a un cliente.

#### Scenario: Casilla sin marcar
- **WHEN** un miembro intenta anotar a un cliente sin marcar el consentimiento
- **THEN** el botón no permite continuar y se explica el motivo

### Requirement: Registro de corte a prueba de doble toque
El sistema SHALL generar una clave de idempotencia por cada intento de registrar un corte y SHALL deshabilitar el botón mientras la operación está en curso.

#### Scenario: Doble toque
- **WHEN** un barbero toca dos veces seguidas "Corte realizado"
- **THEN** se registra un único corte y se muestra un aviso con los puntos sumados

#### Scenario: Cooldown
- **WHEN** la operación es rechazada con `COOLDOWN`
- **THEN** se muestra un aviso claro y el saldo en pantalla no cambia

### Requirement: Canje con confirmación
El sistema SHALL requerir dos toques para canjear un premio: el primero arma la confirmación y el segundo la ejecuta, y la confirmación SHALL vencer a los 4 segundos.

#### Scenario: Confirmación vencida
- **WHEN** un barbero toca "Canjear" y no confirma en 4 segundos
- **THEN** el botón vuelve a "Canjear" y no se descuentan puntos

#### Scenario: Canje confirmado
- **WHEN** un barbero toca "Canjear" y luego "Confirmar" dentro de los 4 segundos
- **THEN** se descuentan los puntos y se muestra el aviso de canje

### Requirement: Acciones exclusivas del dueño
El sistema SHALL mostrar el ajuste manual de puntos y la anulación de movimientos solo a los dueños.

#### Scenario: Vista de barbero
- **WHEN** un barbero abre la ficha de un cliente
- **THEN** no ve el ajuste manual ni los botones de anulación

### Requirement: Lista de clientes
El sistema SHALL listar a los clientes de la barbería ordenados por puntos y SHALL permitir buscar por nombre o teléfono.

#### Scenario: Búsqueda por nombre
- **WHEN** un miembro escribe parte de un nombre en el buscador
- **THEN** la lista muestra solo los clientes que coinciden

### Requirement: Actividad reciente
El sistema SHALL mostrar los últimos 40 movimientos con persona, motivo, hora y signo, y SHALL permitir a los dueños anular desde esa lista.

#### Scenario: Corte recién cargado
- **WHEN** un barbero registra un corte
- **THEN** el movimiento aparece en la sección Actividad sin recargar la página

### Requirement: Solo lectura sin permiso de escritura
El sistema SHALL mostrar un aviso claro y no ofrecer acciones de escritura a un usuario sin permiso de escritura.

#### Scenario: Miembro sin permiso
- **WHEN** un usuario con acceso de solo lectura abre Caja
- **THEN** ve el aviso de solo lectura y ningún botón de acción
