# Spec Delta

## Purpose

Premia al cliente que trae amigos, acreditando los puntos una sola vez por invitado y solo cuando el invitado realmente visita la barbería.

## ADDED Requirements

### Requirement: Acreditación en la primera visita del invitado
El sistema SHALL acreditar al invitador los puntos por invitar en la primera visita del invitado y SHALL NOT acreditarlos en visitas posteriores.

#### Scenario: Primera visita del invitado
- **WHEN** un invitado con invitador vinculado registra su primera visita
- **THEN** el invitador recibe los puntos por invitar en un movimiento de tipo referido

#### Scenario: Segunda visita del invitado
- **WHEN** el mismo invitado registra su segunda visita
- **THEN** no se crea un nuevo movimiento para el invitador

### Requirement: Un crédito por invitado
El sistema SHALL garantizar que cada invitado genere como máximo un movimiento de referido en su barbería.

#### Scenario: Intento de duplicar el referido
- **WHEN** se intenta crear un segundo movimiento de referido para el mismo invitado
- **THEN** la operación es rechazada por duplicado

### Requirement: Sin autoinvitación
El sistema SHALL rechazar que un cliente figure como su propio invitador.

#### Scenario: Cliente se invita a sí mismo
- **WHEN** se anota a un cliente indicando su propio teléfono como invitador
- **THEN** el alta se completa sin vínculo de invitación

### Requirement: Referidos desactivables
El sistema SHALL omitir la acreditación cuando la barbería define cero puntos por invitar.

#### Scenario: Barbería sin referidos
- **WHEN** un invitado registra su primera visita en una barbería con 0 puntos por invitar
- **THEN** no se crea movimiento de referido
