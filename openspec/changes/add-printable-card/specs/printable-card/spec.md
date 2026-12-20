# Spec Delta

## Purpose

Permite al dueño descargar una tarjeta con QR lista para imprimir y plastificar, que lleva al cliente directo a su vista de puntos y resume las reglas, los premios y los precios de la barbería.

## ADDED Requirements

### Requirement: Tamaños de impresión
El sistema SHALL generar la tarjeta como imagen PNG en tamaño A5 de 1748 por 2480 píxeles o A6 de 1240 por 1748 píxeles, a elección del dueño.

#### Scenario: Descarga en A5
- **WHEN** un dueño elige A5 y descarga la tarjeta
- **THEN** obtiene un PNG de 1748 por 2480 píxeles

#### Scenario: Descarga en A6
- **WHEN** un dueño elige A6 y descarga la tarjeta
- **THEN** obtiene un PNG de 1240 por 1748 píxeles

### Requirement: QR hacia la vista del cliente
El sistema SHALL codificar en el QR la dirección `https://<dominio>/b/<slug>?src=qr` con corrección de errores nivel Q, y SHALL darle un lado impreso de al menos 3 centímetros.

#### Scenario: Lectura del QR generado
- **WHEN** se decodifica el QR del PNG generado para `barberia-a`
- **THEN** el contenido es exactamente `https://<dominio>/b/barberia-a?src=qr`

### Requirement: Contenido de la tarjeta
El sistema SHALL incluir en la tarjeta el nombre y la frase de la barbería, el título "ESCANEÁ Y MIRÁ TUS PUNTOS", los tres pasos, las reglas de puntos activas, hasta 4 premios con su costo y hasta 4 servicios con su precio.

#### Scenario: Más premios y servicios que el espacio
- **WHEN** la barbería tiene 7 premios y 8 servicios activos
- **THEN** la tarjeta muestra 4 premios y 4 servicios

#### Scenario: Referidos desactivados
- **WHEN** la barbería tiene 0 puntos por invitar
- **THEN** la regla de puntos de la tarjeta no menciona a los amigos

### Requirement: Textos largos
El sistema SHALL reducir el tamaño del texto hasta la mitad cuando no cabe y SHALL cortarlo con puntos suspensivos si aun así excede su espacio, sin salirse del área de la tarjeta.

#### Scenario: Nombre de 40 caracteres
- **WHEN** el nombre de la barbería tiene 40 caracteres
- **THEN** el nombre se reduce hasta caber dentro de la cabecera

### Requirement: Barbería sin premios
El sistema SHALL mostrar "Consultá en caja" en la columna de premios cuando la barbería no tiene premios activos.

#### Scenario: Sin premios
- **WHEN** se genera la tarjeta de una barbería sin premios
- **THEN** la columna de premios muestra "Consultá en caja"

### Requirement: Contraste del color de marca
El sistema SHALL elegir el color del texto sobre la píldora de reglas según la luminancia del color de marca para mantener la legibilidad.

#### Scenario: Color de marca muy claro
- **WHEN** el color de marca es `#f5e663`
- **THEN** el texto de la píldora es oscuro

### Requirement: Fondo blanco fijo
El sistema SHALL generar la tarjeta siempre sobre fondo blanco, independientemente del tema del sitio.

#### Scenario: Sitio en modo oscuro
- **WHEN** el dueño descarga la tarjeta con el sitio en tema oscuro
- **THEN** la imagen tiene fondo blanco

### Requirement: Dominio inválido
El sistema SHALL omitir el QR y mostrar un aviso cuando el dominio configurado no sea una dirección `https://` válida.

#### Scenario: Dominio sin https
- **WHEN** el dominio configurado es `http://ejemplo.com`
- **THEN** la tarjeta muestra un recuadro con el aviso en lugar del QR y la descarga advierte el problema
