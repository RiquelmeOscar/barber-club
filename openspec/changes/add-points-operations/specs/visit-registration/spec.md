# Spec Delta

## Purpose

Permite registrar los cortes de un cliente y sumar los puntos definidos por la barbería, evitando cargas duplicadas por doble toque, reintentos o dos barberos a la vez.

## ADDED Requirements

### Requirement: Visita suma los puntos de la regla
El sistema SHALL sumar al cliente los puntos por corte definidos en la barbería al registrar una visita y SHALL incrementar su cantidad de visitas.

#### Scenario: Corte con 10 puntos
- **WHEN** un miembro registra una visita en una barbería con 10 puntos por corte
- **THEN** el saldo del cliente aumenta en 10 y se crea un movimiento de tipo visita

#### Scenario: Regla en cero puntos
- **WHEN** se registra una visita en una barbería con 0 puntos por corte
- **THEN** se cuenta la visita y no se crea movimiento de puntos

### Requirement: Cooldown entre visitas
El sistema SHALL rechazar una visita del mismo cliente dentro del intervalo de cooldown de la barbería con el código `COOLDOWN`, y SHALL permitir a un dueño forzarla indicando un motivo.

#### Scenario: Segunda visita dentro del cooldown
- **WHEN** se registra una visita 30 minutos después de otra con un cooldown de 120 minutos
- **THEN** la operación es rechazada con `COOLDOWN` y el saldo no cambia

#### Scenario: Dueño fuerza la visita
- **WHEN** un dueño registra la misma visita forzada con un motivo
- **THEN** la visita se registra y queda auditada

#### Scenario: Barbero intenta forzar
- **WHEN** un barbero intenta forzar una visita dentro del cooldown
- **THEN** la operación es rechazada con `NOT_OWNER`

### Requirement: Idempotencia de la visita
El sistema SHALL devolver el mismo resultado, sin crear movimientos nuevos, cuando se repite una visita con la misma clave de idempotencia.

#### Scenario: Doble toque
- **WHEN** la misma solicitud de visita llega dos veces con la misma clave
- **THEN** existe un único movimiento y ambas respuestas informan el mismo resultado

### Requirement: Visitas solo en barberías activas
El sistema SHALL rechazar visitas en una barbería pausada o archivada con el código `SHOP_PAUSED`.

#### Scenario: Barbería pausada
- **WHEN** un miembro registra una visita en una barbería pausada
- **THEN** la operación es rechazada con `SHOP_PAUSED`

### Requirement: Atomicidad ante concurrencia
El sistema SHALL serializar las operaciones simultáneas sobre un mismo cliente de modo que el saldo final coincida con la suma de los movimientos.

#### Scenario: Diez visitas simultáneas con claves distintas
- **WHEN** llegan diez solicitudes de visita simultáneas dentro del cooldown para el mismo cliente
- **THEN** exactamente una se registra y las demás fallan con `COOLDOWN`
