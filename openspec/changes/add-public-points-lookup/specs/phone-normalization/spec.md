# Spec Delta

## Purpose

Garantiza que un mismo teléfono se identifique igual sin importar cómo lo escriba la persona, en el frontend y en el servidor.

## ADDED Requirements

### Requirement: Normalización a formato internacional
El sistema SHALL convertir los teléfonos a formato internacional E.164 tomando Argentina como país por defecto, de modo que distintas escrituras de un mismo celular produzcan el mismo valor.

#### Scenario: Formatos argentinos equivalentes
- **WHEN** se normalizan `11 5555 1234`, `011 15 5555-1234` y `+54 9 11 5555 1234`
- **THEN** los tres resultan en `+5491155551234`

### Requirement: Rechazo de números sin código de área
El sistema SHALL rechazar los teléfonos argentinos sin código de área y SHALL mostrar el mensaje "Revisá el número. Agregá el código de área, por ejemplo 11."

#### Scenario: Número sin área
- **WHEN** se ingresa `5555-1234`
- **THEN** el número es inválido y se muestra el mensaje de código de área

#### Scenario: Entrada inválida
- **WHEN** se ingresa `abc`, un texto vacío o un número de 5 dígitos
- **THEN** el número es inválido

### Requirement: Números internacionales válidos
El sistema SHALL aceptar números internacionales válidos y guardarlos en formato E.164.

#### Scenario: Número de Uruguay
- **WHEN** se ingresa `+598 99 123 456`
- **THEN** el número es válido y se guarda en formato E.164

### Requirement: Misma normalización en cliente y servidor
El sistema SHALL aplicar la misma lógica de normalización en el frontend, en las funciones de servidor y en la consulta pública.

#### Scenario: Consulta con distinto formato
- **WHEN** un cliente anotado como `+5491155551234` consulta escribiendo `011 15 5555-1234`
- **THEN** se lo encuentra como el mismo cliente
