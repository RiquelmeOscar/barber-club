# Spec Delta

## Purpose

Permite al dueño sumar a su equipo, definir qué puede hacer cada persona y quitar accesos de forma segura.

## ADDED Requirements

### Requirement: Invitación por email
El sistema SHALL permitir a los dueños invitar a una persona por email con rol de dueño o barbero, generando un link de un solo uso que vence a los 7 días.

#### Scenario: Invitación de un barbero
- **WHEN** un dueño invita a `ana@ejemplo.com` como barbero
- **THEN** se crea una invitación pendiente y se envía el link a ese email

#### Scenario: Link vencido
- **WHEN** una persona abre un link de invitación con más de 7 días
- **THEN** se informa que venció y no se concede acceso

#### Scenario: Link ya usado
- **WHEN** una persona abre un link de invitación que ya fue aceptado
- **THEN** no se concede acceso por segunda vez

### Requirement: Aceptación de la invitación
El sistema SHALL agregar a la persona invitada al equipo con el rol indicado cuando acepta con una sesión iniciada con el email invitado.

#### Scenario: Email distinto
- **WHEN** una persona con otro email abre el link
- **THEN** se rechaza la aceptación con un mensaje claro

### Requirement: Cambio de rol y baja
El sistema SHALL permitir a los dueños cambiar el rol de un miembro y quitarle el acceso, con efecto inmediato.

#### Scenario: Quitar acceso
- **WHEN** un dueño quita a un barbero
- **THEN** la próxima operación de esa persona es rechazada por falta de permiso

### Requirement: Siempre un dueño
El sistema SHALL impedir quitar o degradar al último dueño activo de una barbería.

#### Scenario: Último dueño
- **WHEN** el único dueño intenta cambiarse a barbero
- **THEN** la operación se rechaza explicando el motivo

### Requirement: Solo los dueños gestionan el equipo
El sistema SHALL ocultar y rechazar la gestión de equipo a los barberos.

#### Scenario: Barbero intenta invitar
- **WHEN** un barbero intenta crear una invitación
- **THEN** el servidor la rechaza por falta de permiso
