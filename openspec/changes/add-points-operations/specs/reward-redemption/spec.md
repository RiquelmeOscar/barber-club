# Spec Delta

## Purpose

Permite canjear puntos por los premios que cada barbería decide ofrecer, sin dejar saldos negativos ni canjes duplicados.

## ADDED Requirements

### Requirement: Canje con saldo suficiente
El sistema SHALL restar el costo del premio al saldo del cliente y SHALL registrar un movimiento negativo de tipo canje asociado al premio.

#### Scenario: Canje de un premio de 50 puntos
- **WHEN** un cliente con 120 puntos canjea un premio de 50 puntos
- **THEN** su saldo pasa a 70 y existe un movimiento de canje de -50

### Requirement: Saldo insuficiente
El sistema SHALL rechazar el canje con el código `INSUFFICIENT_POINTS` cuando el saldo no alcanza y SHALL NOT modificar el saldo.

#### Scenario: Canje sin saldo
- **WHEN** un cliente con 45 puntos intenta canjear un premio de 50 puntos
- **THEN** la operación es rechazada con `INSUFFICIENT_POINTS` y el saldo sigue en 45

### Requirement: Premios válidos
El sistema SHALL aceptar solo premios activos de la misma barbería y SHALL rechazar los inactivos con `REWARD_INACTIVE`.

#### Scenario: Premio inactivo
- **WHEN** se intenta canjear un premio desactivado
- **THEN** la operación es rechazada con `REWARD_INACTIVE`

#### Scenario: Premio de otra barbería
- **WHEN** se intenta canjear un premio que pertenece a otra barbería
- **THEN** la operación es rechazada

### Requirement: Canje seguro ante concurrencia
El sistema SHALL garantizar que canjes simultáneos sobre el mismo cliente nunca dejen un saldo negativo ni usen puntos más de una vez.

#### Scenario: Veinte canjes simultáneos con saldo para uno
- **WHEN** llegan veinte solicitudes de canje simultáneas de un premio de 100 puntos para un cliente con 100 puntos
- **THEN** exactamente una tiene éxito y el saldo final es 0

### Requirement: Idempotencia del canje
El sistema SHALL devolver el mismo resultado, sin descontar otra vez, cuando se repite un canje con la misma clave de idempotencia.

#### Scenario: Reintento por falla de red
- **WHEN** el mismo canje llega dos veces con la misma clave
- **THEN** los puntos se descuentan una sola vez
