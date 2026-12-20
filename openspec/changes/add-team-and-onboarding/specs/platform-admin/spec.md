# Spec Delta

## Purpose

Da a los administradores de la plataforma una vista mínima para supervisar las barberías sin acceder a datos personales de clientes.

## ADDED Requirements

### Requirement: Acceso restringido a administradores
El sistema SHALL permitir el acceso a `/admin` solo a administradores de plataforma registrados en su tabla propia.

#### Scenario: Usuario común
- **WHEN** un dueño abre `/admin`
- **THEN** ve un mensaje de falta de acceso

### Requirement: Listado de barberías
El sistema SHALL listar las barberías con su estado, fecha de alta, cantidad de miembros y cantidad de clientes, sin mostrar nombres ni teléfonos de clientes.

#### Scenario: Vista general
- **WHEN** un administrador abre el listado
- **THEN** ve las métricas de cada barbería y ningún dato personal de clientes

### Requirement: Acciones ordenadas por uso
El sistema SHALL mostrar en cada barbería una sola acción a la vista y SHALL agrupar aparte reenviar la invitación, pausar, reactivar y archivar.

#### Scenario: Barbería activa
- **WHEN** un administrador mira una barbería activa
- **THEN** ve "Abrir como soporte", y encuentra "Pausar" y "Archivar" en "Más opciones"

### Requirement: Pausar y reactivar
El sistema SHALL permitir a los administradores pausar y reactivar una barbería, y SHALL registrar la acción en la auditoría.

#### Scenario: Pausa por abuso
- **WHEN** un administrador pausa una barbería
- **THEN** su equipo deja de poder registrar movimientos y queda un registro con el motivo
