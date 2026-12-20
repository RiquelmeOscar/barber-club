# Spec Delta

## Purpose

Permite al equipo de una barbería acceder al panel con su email, sin contraseñas, y mantiene el panel fuera del alcance de quien no pertenece al equipo.

## ADDED Requirements

### Requirement: Ingreso por link enviado al email
El sistema SHALL permitir a los miembros del equipo iniciar sesión recibiendo un link por email, sin contraseña.

#### Scenario: Solicitud de ingreso
- **WHEN** un miembro ingresa su email en `/login`
- **THEN** recibe un link de acceso y la pantalla confirma que lo revise

### Requirement: Destino después de ingresar
El sistema SHALL llevar a cada persona a su lugar de trabajo sin hacerle elegir cuando no hace falta: la página que quería abrir, su única barbería, o la última que abrió en ese dispositivo si todavía tiene acceso.

#### Scenario: Una sola barbería
- **WHEN** ingresa un barbero que trabaja en una sola barbería
- **THEN** ve directamente la Caja de esa barbería

#### Scenario: Varias barberías
- **WHEN** ingresa una persona con varias barberías que ya abrió una en ese dispositivo
- **THEN** ve la última que abrió

#### Scenario: Dispositivo compartido
- **WHEN** la última barbería abierta en el dispositivo no es de quien ingresa
- **THEN** el sistema la ignora

### Requirement: Rutas del panel protegidas
El sistema SHALL redirigir a `/login` a quien intente abrir `/panel/<slug>` sin sesión.

#### Scenario: Sin sesión
- **WHEN** una persona sin sesión abre `/panel/barberia-a`
- **THEN** es redirigida a `/login`

### Requirement: Acceso solo a barberías propias
El sistema SHALL mostrar el panel de una barbería únicamente a sus miembros y SHALL mostrar un mensaje claro a quien tenga sesión sin pertenecer a ella.

#### Scenario: Usuario de otra barbería
- **WHEN** un barbero de la barbería A abre `/panel/barberia-b`
- **THEN** ve un mensaje de falta de acceso y ningún dato de la barbería B

### Requirement: Cierre de sesión
El sistema SHALL ofrecer cerrar la sesión y SHALL invalidar el acceso en ese dispositivo.

#### Scenario: Cerrar sesión
- **WHEN** un miembro toca "Cerrar sesión"
- **THEN** vuelve a `/login` y no puede abrir el panel sin ingresar de nuevo
