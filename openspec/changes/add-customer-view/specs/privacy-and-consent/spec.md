# Spec Delta

## Purpose

Informa a los clientes qué datos se guardan y para qué, y fija las reglas de tratamiento de datos personales dentro del producto.

## ADDED Requirements

### Requirement: Página de privacidad pública
El sistema SHALL publicar `/privacidad` con qué datos se guardan, para qué se usan, quién los ve y cómo pedir la baja, y SHALL enlazarla desde la vista del cliente.

#### Scenario: Acceso desde la vista del cliente
- **WHEN** un cliente toca el enlace de privacidad en `/b/<slug>`
- **THEN** se abre la página de privacidad sin pedir sesión

### Requirement: Minimización de datos
El sistema SHALL guardar de cada cliente solamente el nombre de pila y el teléfono, y SHALL NOT solicitar apellido, email ni documento.

#### Scenario: Formulario de alta
- **WHEN** un miembro anota a un cliente
- **THEN** el formulario solo pide nombre, teléfono, invitador opcional y las casillas de consentimiento

### Requirement: Sin datos personales en registros técnicos
El sistema SHALL NOT escribir teléfonos ni nombres de clientes en logs de aplicación, mensajes de error ni herramientas de monitoreo.

#### Scenario: Error durante una consulta
- **WHEN** ocurre un error en la consulta pública
- **THEN** el registro del error no contiene el teléfono consultado

### Requirement: Comunicaciones solo con consentimiento
El sistema SHALL NOT enviar comunicaciones a un cliente que no haya aceptado expresamente el consentimiento de comunicaciones.

#### Scenario: Cliente sin consentimiento de comunicaciones
- **WHEN** se selecciona a un cliente sin consentimiento de comunicaciones para una campaña
- **THEN** el cliente queda excluido del envío
