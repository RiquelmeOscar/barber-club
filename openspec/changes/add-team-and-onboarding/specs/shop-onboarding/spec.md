# Spec Delta

## Purpose

Guía a un dueño nuevo para crear su barbería con valores iniciales sensatos y dejarla lista para recibir clientes.

## ADDED Requirements

### Requirement: Asistente de alta en cinco pasos
El sistema SHALL ofrecer un asistente con los pasos datos de la barbería, reglas de puntos, premios opcionales, servicios y descarga de la tarjeta, mostrando el progreso.

#### Scenario: Alta completa
- **WHEN** un dueño completa los cinco pasos
- **THEN** la barbería queda activa, el dueño queda registrado y puede descargar su tarjeta

### Requirement: Valores iniciales sugeridos
El sistema SHALL proponer reglas y premios iniciales editables, y SHALL permitir omitir los premios.

#### Scenario: Omitir premios
- **WHEN** un dueño avanza sin definir premios
- **THEN** la barbería se crea sin premios y funciona normalmente

### Requirement: Slug único y seguro
El sistema SHALL generar un slug único a partir del nombre, agregar un sufijo ante colisiones y SHALL rechazar slugs reservados.

#### Scenario: Nombre repetido
- **WHEN** se crea una barbería cuyo slug ya existe
- **THEN** el nuevo slug lleva un sufijo numérico

#### Scenario: Nombre reservado
- **WHEN** el nombre genera el slug `admin`
- **THEN** el sistema lo modifica para que no coincida con una ruta reservada

### Requirement: Protección contra altas automatizadas
El sistema SHALL verificar una prueba anti-bots y limitar las altas por origen antes de crear una barbería.

#### Scenario: Demasiadas altas
- **WHEN** un mismo origen supera el límite de altas por hora
- **THEN** se rechaza la nueva alta con un mensaje de espera
