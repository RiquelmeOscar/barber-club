# Spec Delta

## Purpose

Permite al equipo de una barbería anotar clientes en el club, registrando su consentimiento, evitando duplicados y otorgando puntos de bienvenida si la barbería los definió.

## ADDED Requirements

### Requirement: Alta con consentimiento obligatorio
El sistema SHALL exigir el consentimiento del cliente al anotarlo, SHALL registrar la fecha del consentimiento y SHALL registrar por separado, sin marcar por defecto, el consentimiento opcional para comunicaciones.

#### Scenario: Alta con consentimiento
- **WHEN** un miembro anota a un cliente confirmando el consentimiento
- **THEN** el cliente queda creado con la fecha de consentimiento registrada

#### Scenario: Alta sin consentimiento
- **WHEN** un miembro intenta anotar a un cliente sin confirmar el consentimiento
- **THEN** la operación es rechazada y no se crea el cliente

### Requirement: Teléfono único por barbería
El sistema SHALL normalizar el teléfono y SHALL rechazar el alta de un cliente cuyo teléfono ya existe en esa barbería, con el código de error `DUPLICATE_PHONE`.

#### Scenario: Mismo teléfono con otro formato
- **WHEN** se anota a un cliente con `011 15 5555-0150` y ya existe `+5491155550150`
- **THEN** la operación es rechazada con `DUPLICATE_PHONE`

#### Scenario: Teléfono inválido
- **WHEN** se intenta anotar a un cliente con un teléfono sin código de área
- **THEN** la operación es rechazada con `INVALID_PHONE`

### Requirement: Puntos de bienvenida configurables
El sistema SHALL otorgar los puntos de bienvenida definidos por la barbería al anotar a un cliente y SHALL NOT crear movimiento cuando el valor es cero.

#### Scenario: Bienvenida de 10 puntos
- **WHEN** se anota a un cliente en una barbería con 10 puntos de bienvenida
- **THEN** el cliente queda con saldo 10 y un movimiento de bienvenida

#### Scenario: Sin puntos de bienvenida
- **WHEN** se anota a un cliente en una barbería con bienvenida en cero
- **THEN** el cliente queda con saldo 0 y sin movimientos

### Requirement: Invitador opcional sin acreditación inmediata
El sistema SHALL permitir indicar quién invitó al cliente, SHALL vincularlo si existe en esa barbería y SHALL NOT acreditar puntos al invitador en el momento del alta.

#### Scenario: Invitador existente
- **WHEN** se anota a un cliente indicando el teléfono de un cliente existente
- **THEN** queda vinculado como invitado y el saldo del invitador no cambia

#### Scenario: Invitador inexistente
- **WHEN** se anota a un cliente indicando un teléfono que no está en el club
- **THEN** el cliente queda anotado sin vínculo y la respuesta avisa que no se encontró al invitador

### Requirement: Barbería pausada
El sistema SHALL rechazar altas en una barbería pausada o archivada con el código `SHOP_PAUSED`.

#### Scenario: Alta en barbería pausada
- **WHEN** un miembro intenta anotar a un cliente en una barbería pausada
- **THEN** la operación es rechazada con `SHOP_PAUSED`
