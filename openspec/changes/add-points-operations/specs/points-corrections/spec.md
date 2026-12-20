# Spec Delta

## Purpose

Permite al dueño corregir errores y cumplir pedidos de baja sin romper la trazabilidad del libro de puntos.

## ADDED Requirements

### Requirement: Ajuste manual acotado y justificado
El sistema SHALL permitir solo a los dueños sumar o restar puntos manualmente, SHALL exigir un motivo y SHALL limitar cada ajuste a 500 puntos en valor absoluto.

#### Scenario: Ajuste válido
- **WHEN** un dueño ajusta +20 puntos con el motivo "Cortesía por demora"
- **THEN** se crea un movimiento de ajuste con el motivo y el saldo aumenta en 20

#### Scenario: Ajuste sin motivo
- **WHEN** un dueño intenta un ajuste sin motivo
- **THEN** la operación es rechazada con `NOTE_REQUIRED`

#### Scenario: Ajuste excesivo
- **WHEN** un dueño intenta un ajuste de 900 puntos
- **THEN** la operación es rechazada con `ADJUST_LIMIT`

#### Scenario: Barbero intenta ajustar
- **WHEN** un barbero intenta un ajuste manual
- **THEN** la operación es rechazada con `NOT_OWNER`

### Requirement: Anulación por movimiento compensatorio
El sistema SHALL permitir a los dueños anular un movimiento creando uno opuesto que referencia al original, con motivo obligatorio, y SHALL permitir anular cada movimiento una sola vez.

#### Scenario: Anular una visita cargada por error
- **WHEN** un dueño anula un movimiento de +10 con un motivo
- **THEN** se crea un movimiento de -10 vinculado al original y el saldo vuelve al valor anterior

#### Scenario: Anular dos veces
- **WHEN** un dueño intenta anular un movimiento ya anulado
- **THEN** la operación es rechazada

### Requirement: Anulación que no deja saldo negativo
El sistema SHALL rechazar una anulación que dejaría el saldo del cliente por debajo de cero, con un mensaje que explique el motivo.

#### Scenario: Anulación sobre puntos ya canjeados
- **WHEN** un dueño anula +50 puntos de un cliente que ya canjeó esos puntos y tiene saldo 10
- **THEN** la operación es rechazada y el saldo sigue en 10

### Requirement: Anonimización de clientes
El sistema SHALL permitir a los dueños anonimizar a un cliente, borrando su nombre y su teléfono y conservando sus movimientos sin datos personales, y SHALL registrar la acción en el log de auditoría.

#### Scenario: Pedido de baja
- **WHEN** un dueño anonimiza a un cliente
- **THEN** el nombre y el teléfono quedan vacíos, los movimientos se conservan y existe una entrada de auditoría

#### Scenario: Cliente anonimizado no puede operar
- **WHEN** se intenta registrar una visita para un cliente anonimizado
- **THEN** la operación es rechazada con `CUSTOMER_NOT_FOUND`
