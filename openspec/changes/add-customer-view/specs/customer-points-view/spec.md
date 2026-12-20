# Spec Delta

## Purpose

Muestra al cliente sus puntos, su avance hacia el próximo premio y cómo sumar más, en una pantalla simple pensada para el celular.

## ADDED Requirements

### Requirement: Ruta pública de la barbería
El sistema SHALL ofrecer la ruta `/b/<slug>` sin necesidad de iniciar sesión, mostrando el nombre y la frase de la barbería y un formulario para ingresar el teléfono.

#### Scenario: Apertura desde el QR
- **WHEN** un cliente escanea el QR y se abre `/b/barberia-a`
- **THEN** ve el nombre de la barbería y el campo de teléfono sin pedirle cuenta

#### Scenario: Barbería inexistente
- **WHEN** se abre una ruta con un slug que no existe
- **THEN** se muestra un mensaje amable con un enlace al inicio

### Requirement: Resultado de puntos
El sistema SHALL mostrar al cliente anotado su nombre de pila, su saldo, la barra de avance hacia el próximo premio, la lista de premios con su estado y los últimos movimientos con signo y fecha.

#### Scenario: Cliente con 45 puntos
- **WHEN** un cliente con 45 puntos consulta en una barbería con premios de 50 y 100 puntos
- **THEN** ve "Te faltan 5 puntos" para el premio de 50, ese premio como "Faltan 5" y el de 100 como "Faltan 55"

#### Scenario: Cliente con saldo para todos los premios
- **WHEN** un cliente con 120 puntos consulta
- **THEN** todos los premios figuran como "Disponible" y no se muestra un próximo premio

### Requirement: Barbería sin premios
El sistema SHALL ocultar la barra de avance y la sección de premios cuando la barbería no tiene premios activos.

#### Scenario: Sin premios activos
- **WHEN** un cliente consulta en una barbería sin premios
- **THEN** ve su saldo y sus movimientos sin barra ni lista de premios

### Requirement: Estados explícitos
El sistema SHALL mostrar un mensaje específico para cada estado: cargando, teléfono inválido, cliente no anotado, límite de intentos, barbería pausada, sin conexión y error inesperado, y SHALL NOT dejar la pantalla en blanco.

#### Scenario: Cliente no anotado
- **WHEN** se consulta un teléfono que no está en el club
- **THEN** el mensaje indica que debe pedirle al barbero que lo anote

#### Scenario: Límite de intentos
- **WHEN** la consulta recibe el aviso de límite excedido
- **THEN** el mensaje pide esperar un minuto antes de reintentar

#### Scenario: Sin conexión
- **WHEN** el dispositivo no tiene conexión al consultar
- **THEN** se muestra el aviso de falta de conexión y se mantiene el teléfono escrito

### Requirement: Teléfono recordado en el dispositivo
El sistema SHALL recordar el último teléfono consultado solo en el dispositivo del cliente y SHALL funcionar normalmente cuando el almacenamiento local no está disponible.

#### Scenario: Segunda visita
- **WHEN** un cliente vuelve a abrir el link desde el mismo celular
- **THEN** el teléfono aparece cargado y sus puntos se consultan automáticamente

#### Scenario: Almacenamiento bloqueado
- **WHEN** el navegador impide usar el almacenamiento local
- **THEN** la vista funciona y el cliente escribe su teléfono manualmente

### Requirement: Reglas y precios visibles
El sistema SHALL mostrar las reglas de puntos activas y los precios de los servicios activos de la barbería.

#### Scenario: Referidos desactivados
- **WHEN** la barbería tiene 0 puntos por invitar
- **THEN** la sección "Cómo sumás puntos" no menciona los amigos invitados

### Requirement: Uso móvil y accesibilidad
El sistema SHALL ser utilizable a 390 píxeles de ancho sin desplazamiento horizontal, SHALL ofrecer controles de al menos 44 píxeles, SHALL respetar el tema claro y oscuro del dispositivo y SHALL cumplir contraste AA.

#### Scenario: Pantalla de 390 por 844
- **WHEN** se abre la vista en un viewport de 390 por 844
- **THEN** no hay desplazamiento horizontal y los botones miden al menos 44 píxeles

#### Scenario: Modo oscuro
- **WHEN** el dispositivo usa tema oscuro
- **THEN** los textos y fondos mantienen contraste legible
