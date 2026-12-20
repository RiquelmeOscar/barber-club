# Spec Delta

## Purpose

Garantiza que cada barbería vea y modifique solo sus propios datos, que los roles limiten las acciones del equipo y que las escrituras de negocio pasen siempre por funciones controladas.

## ADDED Requirements

### Requirement: Seguridad por fila en todas las tablas
El sistema SHALL activar seguridad por fila en toda tabla del esquema público y SHALL NOT otorgar al rol anónimo acceso directo a ninguna tabla.

#### Scenario: Lectura anónima
- **WHEN** una consulta sin sesión intenta leer clientes, movimientos, premios o miembros
- **THEN** el resultado es vacío o un error de permisos

### Requirement: Aislamiento entre barberías
El sistema SHALL permitir a cada miembro leer únicamente los datos de las barberías en las que tiene membresía.

#### Scenario: Barbero de otra barbería
- **WHEN** un barbero de la barbería A consulta clientes de la barbería B
- **THEN** no obtiene ninguna fila

#### Scenario: Usuario sin membresía
- **WHEN** un usuario autenticado que no pertenece a ninguna barbería consulta cualquier tabla de negocio
- **THEN** no obtiene ninguna fila

### Requirement: Límites del rol barbero
El sistema SHALL impedir que un barbero modifique reglas, premios, servicios, miembros o su propio rol.

#### Scenario: Barbero intenta editar reglas
- **WHEN** un barbero intenta actualizar la configuración de su barbería
- **THEN** la operación es rechazada

#### Scenario: Barbero intenta ascenderse
- **WHEN** un barbero intenta cambiar su rol a dueño
- **THEN** la operación es rechazada y el rol no cambia

### Requirement: Alcance del rol dueño
El sistema SHALL permitir al dueño editar la configuración, los premios y los servicios de su barbería y SHALL NOT permitirle modificar datos de otra barbería.

#### Scenario: Dueño edita su barbería
- **WHEN** el dueño de la barbería A actualiza las reglas de puntos de A
- **THEN** el cambio se guarda

#### Scenario: Dueño edita otra barbería
- **WHEN** el dueño de la barbería A intenta actualizar las reglas de B
- **THEN** la operación es rechazada

### Requirement: Escrituras de negocio solo por funciones
El sistema SHALL NOT permitir inserciones, actualizaciones ni borrados directos sobre clientes y movimientos desde la API pública; esas escrituras SHALL realizarse solo mediante funciones transaccionales.

#### Scenario: Inserción directa de un movimiento
- **WHEN** un barbero intenta insertar directamente una fila en los movimientos
- **THEN** la operación es rechazada

### Requirement: Administración de plataforma
El sistema SHALL reservar la creación y el archivado de barberías a los administradores de plataforma.

#### Scenario: Dueño intenta crear una barbería
- **WHEN** un dueño intenta crear una barbería nueva
- **THEN** la operación es rechazada

#### Scenario: Administrador crea una barbería
- **WHEN** un administrador de plataforma crea una barbería
- **THEN** la barbería queda creada con los valores por defecto
