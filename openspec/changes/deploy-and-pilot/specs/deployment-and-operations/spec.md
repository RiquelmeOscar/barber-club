# Spec Delta

## Purpose

Define cómo se publica, protege, respalda y supervisa el sistema, y cómo se valida con una barbería real antes de ampliarlo.

## ADDED Requirements

### Requirement: Entornos separados
El sistema SHALL mantener entornos independientes de desarrollo, pruebas y producción con bases de datos y claves distintas, y SHALL documentar todas las variables de entorno en un archivo de ejemplo.

#### Scenario: Claves de producción en pruebas
- **WHEN** se revisan las variables del entorno de pruebas
- **THEN** ninguna coincide con las de producción

### Requirement: Pipeline con puerta de calidad
El sistema SHALL ejecutar chequeo de tipos, lint, pruebas unitarias, pruebas de base y pruebas e2e en cada cambio, y SHALL impedir el despliegue a producción si alguna falla.

#### Scenario: Prueba rota
- **WHEN** una prueba falla en el pipeline
- **THEN** el despliegue a producción queda bloqueado

### Requirement: Producción con aprobación manual
El sistema SHALL requerir una aprobación manual explícita antes de desplegar a producción o aplicar migraciones en ella.

#### Scenario: Despliegue solicitado
- **WHEN** se pide desplegar a producción
- **THEN** el pipeline espera la aprobación de una persona autorizada

### Requirement: Sin secretos en el repositorio
El sistema SHALL verificar automáticamente que no haya secretos ni claves privadas en el código ni en el historial de cambios.

#### Scenario: Clave comprometida
- **WHEN** un cambio contiene una clave privada
- **THEN** el pipeline falla indicando el archivo

### Requirement: Cabeceras de seguridad
El sistema SHALL servir las páginas con HTTPS, política de seguridad de contenido, protección contra incrustación y política de referencia restrictiva.

#### Scenario: Revisión de cabeceras
- **WHEN** se solicita la página principal en producción
- **THEN** la respuesta incluye las cabeceras de seguridad definidas

### Requirement: Respaldos y restauración
El sistema SHALL realizar respaldos diarios de la base de datos y SHALL documentar un procedimiento de restauración probado al menos una vez antes del piloto.

#### Scenario: Restauración de prueba
- **WHEN** se restaura un respaldo en un entorno de pruebas
- **THEN** los datos coinciden con los del momento del respaldo

### Requirement: Observabilidad sin datos personales
El sistema SHALL registrar errores y métricas de uso sin incluir teléfonos, nombres ni emails de clientes.

#### Scenario: Error en producción
- **WHEN** ocurre un error con un teléfono en la solicitud
- **THEN** el evento enviado al monitoreo no contiene ese teléfono

### Requirement: Prueba de humo posterior al despliegue
El sistema SHALL ejecutar tras cada despliegue una prueba de humo que abra la vista pública de la barbería de prueba y verifique que responde.

#### Scenario: Despliegue defectuoso
- **WHEN** la prueba de humo falla
- **THEN** el pipeline marca el despliegue como fallido y avisa al responsable

### Requirement: Piloto controlado
El sistema SHALL ejecutarse primero con una sola barbería y un grupo reducido de clientes con consentimiento, y SHALL documentar los criterios de éxito y de pausa antes de ampliarlo.

#### Scenario: Cierre del piloto
- **WHEN** termina el período del piloto
- **THEN** existe un informe con métricas, incidentes y la decisión de ampliar o ajustar
