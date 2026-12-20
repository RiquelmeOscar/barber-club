# Spec Delta

## Purpose

Define el libro de movimientos de puntos como fuente de verdad inmutable, con un saldo derivado siempre consistente y restricciones de datos que impiden estados inválidos.

## ADDED Requirements

### Requirement: Libro de movimientos inmutable
El sistema SHALL tratar los movimientos de puntos como un registro inmutable: SHALL NOT permitir actualizarlos ni borrarlos, y SHALL corregir errores únicamente con un movimiento de anulación que apunte al original.

#### Scenario: Intento de modificar un movimiento
- **WHEN** un usuario intenta actualizar o borrar un movimiento existente
- **THEN** la operación es rechazada y el movimiento queda intacto

### Requirement: Saldo derivado y consistente
El sistema SHALL mantener el saldo de cada cliente igual a la suma de los puntos de sus movimientos, actualizado en la misma transacción que crea el movimiento.

#### Scenario: Visita registrada
- **WHEN** se inserta un movimiento de 10 puntos para un cliente con saldo 40
- **THEN** el saldo del cliente es 50

#### Scenario: Invariante contable
- **WHEN** se compara el saldo de cada cliente con la suma de sus movimientos
- **THEN** no existe ningún cliente donde difieran

### Requirement: Saldo no negativo
El sistema SHALL rechazar cualquier movimiento que deje el saldo de un cliente por debajo de cero.

#### Scenario: Canje que excede el saldo
- **WHEN** se inserta un movimiento de -60 puntos para un cliente con saldo 50
- **THEN** la operación es rechazada y el saldo sigue en 50

### Requirement: Unicidad de clientes por barbería
El sistema SHALL garantizar un único cliente por teléfono dentro de cada barbería y SHALL permitir que el mismo teléfono exista en barberías distintas con saldos independientes.

#### Scenario: Mismo teléfono en la misma barbería
- **WHEN** se intenta crear un segundo cliente con el mismo teléfono en la misma barbería
- **THEN** la operación es rechazada por duplicado

#### Scenario: Mismo teléfono en otra barbería
- **WHEN** se crea un cliente con ese teléfono en otra barbería
- **THEN** queda creado con su propio saldo

### Requirement: Idempotencia a nivel de datos
El sistema SHALL garantizar que no existan dos movimientos con la misma clave de idempotencia dentro de una barbería.

#### Scenario: Clave repetida
- **WHEN** se intenta insertar un segundo movimiento con una clave ya usada en esa barbería
- **THEN** la operación es rechazada por duplicado

### Requirement: Restricciones de integridad de datos
El sistema SHALL validar en la base los rangos y formatos de los campos: slug en minúsculas con guiones (3 a 40), color `#RRGGBB`, puntos de 0 a 1000, costo de premio de 1 a 100000, precio de 0 a 10000000 y teléfono en formato internacional.

#### Scenario: Slug inválido
- **WHEN** se intenta crear una barbería con el slug "Mi Barbería!"
- **THEN** la operación es rechazada

#### Scenario: Puntos fuera de rango
- **WHEN** se intenta guardar 5000 puntos por corte
- **THEN** la operación es rechazada
