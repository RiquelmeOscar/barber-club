# Spec Delta

## Purpose

Permite a un cliente ver sus puntos y premios desde su celular sin crear una cuenta, exponiendo solo lo imprescindible y resistiendo la enumeración de teléfonos.

## ADDED Requirements

### Requirement: Respuesta mínima
El sistema SHALL responder a una consulta pública únicamente con el nombre de pila, los puntos, el próximo premio, los premios activos y los últimos 6 movimientos, y SHALL NOT incluir teléfono, apellido ni identificadores internos.

#### Scenario: Cliente existente
- **WHEN** un cliente consulta con su teléfono en la barbería donde está anotado
- **THEN** la respuesta incluye solo los campos permitidos y ninguno de los prohibidos

### Requirement: Cliente inexistente sin filtrar información
El sistema SHALL responder `found: false` sin ningún dato adicional cuando el teléfono no está anotado, con un tiempo de respuesta comparable al de un cliente existente.

#### Scenario: Teléfono no anotado
- **WHEN** se consulta un teléfono que no está en la barbería
- **THEN** la respuesta es `found: false` y no contiene otros datos

### Requirement: Límite de intentos
El sistema SHALL limitar las consultas a 5 por minuto y 20 por hora por IP, y a 10 por hora por teléfono, y SHALL responder con un aviso de límite excedido al superarlos.

#### Scenario: Sexta consulta en un minuto
- **WHEN** una misma IP realiza 6 consultas en un minuto
- **THEN** la sexta recibe el aviso de límite excedido

### Requirement: Verificación tras fallos repetidos
El sistema SHALL exigir una verificación de Turnstile después de 3 consultas fallidas desde la misma IP.

#### Scenario: Cuarta consulta sin verificación
- **WHEN** una IP con 3 fallos consecutivos consulta sin token de verificación
- **THEN** la consulta es rechazada pidiendo la verificación

### Requirement: Saldos independientes por barbería
El sistema SHALL consultar solo la barbería indicada por el link y SHALL devolver el saldo propio de esa barbería aunque el mismo teléfono esté anotado en otras.

#### Scenario: Mismo teléfono en dos barberías
- **WHEN** un teléfono está anotado en las barberías A y B con saldos 40 y 90 y se consulta la barbería A
- **THEN** la respuesta informa 40 puntos

### Requirement: Registro de intentos sin datos personales
El sistema SHALL registrar los intentos de consulta usando hashes de IP y de teléfono y SHALL eliminar los registros con más de 30 días.

#### Scenario: Purga de intentos antiguos
- **WHEN** se ejecuta la tarea de limpieza
- **THEN** se eliminan los intentos de hace más de 30 días y se conservan los recientes

### Requirement: Barbería pausada consultable
El sistema SHALL permitir consultar puntos en una barbería pausada e indicar que el club está en pausa.

#### Scenario: Consulta en barbería pausada
- **WHEN** un cliente consulta en una barbería pausada
- **THEN** recibe sus puntos junto con el indicador de pausa
