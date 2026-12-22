# Spec Delta

## Purpose

Permite al dueño definir cómo funciona el club de su barbería: apariencia, reglas de puntos, premios opcionales, servicios y estado.

## ADDED Requirements

### Requirement: Datos y apariencia de la barbería
El sistema SHALL permitir a los dueños editar el nombre, la frase corta y el color de marca de su barbería, validando longitudes y formato de color.

#### Scenario: Cambio de nombre
- **WHEN** un dueño guarda un nombre de 2 a 40 caracteres
- **THEN** el nombre se actualiza en el panel, en la vista del cliente y en la tarjeta

#### Scenario: Color inválido
- **WHEN** un dueño ingresa un color que no tiene el formato `#RRGGBB`
- **THEN** el cambio se rechaza con un mensaje

### Requirement: Reglas de puntos y cooldown
El sistema SHALL permitir a los dueños definir puntos por corte, por invitado y de bienvenida (0 a 1000 cada uno) y el cooldown entre visitas (0 a 1440 minutos).

#### Scenario: Desactivar referidos
- **WHEN** un dueño guarda 0 puntos por invitado
- **THEN** la vista del cliente y la tarjeta dejan de mencionar el beneficio por invitar

#### Scenario: Valor fuera de rango
- **WHEN** un dueño intenta guardar 2000 puntos por corte
- **THEN** el cambio se rechaza con "Usá un número entre 0 y 1000."

### Requirement: Premios opcionales
El sistema SHALL permitir a los dueños tener de 0 a 20 premios activos, cada uno con nombre, costo y detalle opcional, y SHALL aclarar en la interfaz que los premios son opcionales.

#### Scenario: Barbería sin premios
- **WHEN** un dueño quita todos los premios y guarda
- **THEN** la barbería funciona sin premios y la vista del cliente no los muestra

#### Scenario: Más de 20 premios
- **WHEN** un dueño intenta tener 21 premios activos
- **THEN** el cambio se rechaza con un mensaje

### Requirement: Servicios y precios
El sistema SHALL permitir a los dueños mantener hasta 30 servicios con nombre y precio en pesos enteros.

#### Scenario: Precio con formato argentino
- **WHEN** un dueño guarda un servicio con precio 12000
- **THEN** se muestra como `$ 12.000` en la vista del cliente

### Requirement: Configuración por partes
El sistema SHALL ofrecer los servicios y precios, los premios, los puntos y los datos del local en pantallas separadas, y cada una SHALL guardar solo su parte sin modificar las demás.

#### Scenario: Cambio de un precio
- **WHEN** un dueño cambia un precio y guarda
- **THEN** vuelve a Mi local, ve el precio nuevo, y los premios y los puntos siguen iguales

#### Scenario: Dos personas cambian partes distintas
- **WHEN** un dueño guarda los puntos mientras otro tiene abierta la pantalla de precios y la guarda después
- **THEN** quedan guardados los dos cambios

### Requirement: Estado de la barbería
El sistema SHALL permitir a los dueños pausar la barbería y SHALL pedir una confirmación explícita antes de pausar o archivar.

#### Scenario: Pausar
- **WHEN** un dueño confirma la pausa
- **THEN** el equipo deja de poder registrar movimientos y los clientes siguen pudiendo consultar sus puntos

### Requirement: Configuración oculta para barberos
El sistema SHALL ocultar a los barberos la sección Mi local, que contiene la configuración y Equipo.

#### Scenario: Vista de barbero
- **WHEN** un barbero abre el panel
- **THEN** ve Caja, Turnos y Actividad, y no ve Mi local

#### Scenario: Dirección de configuración abierta por un barbero
- **WHEN** un barbero abre `/panel/<slug>/local/precios`
- **THEN** el sistema lo lleva a Caja

### Requirement: Registro de cambios de configuración
El sistema SHALL registrar en el log de auditoría cada cambio de reglas, premios y estado con el valor anterior y el nuevo.

#### Scenario: Cambio de premio
- **WHEN** un dueño modifica el costo de un premio
- **THEN** se agrega una entrada de auditoría con su identidad y los valores
