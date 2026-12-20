# Tasks

## 1. Generador

- [ ] 1.1 Portar `drawCard` del prototipo a `lib/card.ts` como función pura parametrizada por ancho; verificar con una prueba que genera un PNG en memoria
- [ ] 1.2 Implementar la generación del QR (nivel Q, margen de 3u) con la URL del dominio configurado; verificar con CRD-03 usando `jsqr` y `pngjs`
- [ ] 1.3 Implementar contenido dinámico (reglas activas, 4 premios, 4 servicios, "Consultá en caja"); verificar con CRD-05 y CRD-06
- [ ] 1.4 Implementar ajuste de textos largos y color de texto por luminancia; verificar con CRD-04 y CRD-08
- [ ] 1.5 Implementar el aviso por dominio inválido; verificar con CRD-07

## 2. Interfaz y descarga

- [ ] 2.1 Construir `/tarjeta/<slug>` con vista previa, selector A5 o A6 y botón de descarga; verificar con un e2e que descarga el archivo
- [ ] 2.2 Verificar tamaños exactos de salida con CRD-01 y CRD-02
- [ ] 2.3 Verificar que la tarjeta se genera con fondo blanco aunque el sitio esté en modo oscuro

## 3. Calidad

- [ ] 3.1 Imprimir una tarjeta A6 de prueba, plastificarla y escanearla desde 30 y 40 cm con luz baja y normal; documentar el resultado en el pull request
- [ ] 3.2 Guardar PNG de referencia de la barbería de prueba para comparación visual; verificar que la prueba visual falla si cambia el diseño sin querer
