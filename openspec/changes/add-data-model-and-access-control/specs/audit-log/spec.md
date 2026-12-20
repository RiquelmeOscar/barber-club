# Spec Delta

## Purpose

Deja constancia inalterable de las acciones sensibles sobre configuración, equipo y datos personales, para poder investigar errores y abusos.

## ADDED Requirements

### Requirement: Registro de acciones sensibles
El sistema SHALL registrar en un log de auditoría, con autor, momento y detalle, los cambios de reglas y premios, las altas y bajas de miembros, las anonimizaciones de clientes y los accesos de soporte de la plataforma.

#### Scenario: Cambio de reglas
- **WHEN** un dueño modifica los puntos por corte
- **THEN** se agrega una entrada con su identidad, la fecha y el valor anterior y nuevo

#### Scenario: Acceso de soporte
- **WHEN** un administrador de plataforma abre el panel de una barbería
- **THEN** se agrega una entrada que identifica al administrador y a la barbería

### Requirement: Log solo escribible por el sistema
El sistema SHALL permitir escribir el log de auditoría únicamente mediante funciones del servidor y SHALL NOT permitir editar ni borrar entradas.

#### Scenario: Intento de borrar una entrada
- **WHEN** cualquier usuario intenta borrar o editar una entrada del log
- **THEN** la operación es rechazada

### Requirement: Lectura restringida del log
El sistema SHALL permitir leer el log de una barbería solo a sus dueños y a los administradores de plataforma.

#### Scenario: Barbero consulta el log
- **WHEN** un barbero intenta leer el log de auditoría
- **THEN** no obtiene ninguna fila
