# Tasks

## 1. Base de la interfaz

- [ ] 1.1 Crear los tokens de diseño (colores claro y oscuro, tipografías, espaciado) en `styles/tokens.css` según `docs/03-ux-pantallas-y-tarjeta.md`; verificar con una prueba visual en ambos temas
- [ ] 1.2 Crear el enrutamiento (`/`, `/b/:slug`, `/privacidad`) y la página de barbería inexistente; verificar con una prueba e2e de cada ruta

## 2. Vista del cliente

- [ ] 2.1 Construir el encabezado, el formulario de teléfono y la integración con la consulta pública; verificar con pruebas de componente y un e2e con el cliente del seed
- [ ] 2.2 Construir el resultado (saldo, barra, premios con estado, movimientos) con la lógica de próximo premio en `lib/points.ts`; verificar con pruebas unitarias PT-03 a PT-05
- [ ] 2.3 Implementar los estados (cargando, inválido, no anotado, límite, pausada, sin conexión, error); verificar con pruebas e2e que simulan cada respuesta
- [ ] 2.4 Recordar el teléfono en el dispositivo con manejo de almacenamiento bloqueado; verificar con un e2e que bloquea el almacenamiento
- [ ] 2.5 Mostrar reglas y precios según la configuración; verificar con el caso de referidos desactivados

## 3. Privacidad

- [ ] 3.1 Escribir `/privacidad` como borrador y enlazarla desde la vista; verificar que el enlace funciona y que el texto lleva la nota "sujeto a revisión profesional"
- [ ] 3.2 Revisar que ningún log, error ni evento de monitoreo contenga teléfonos o nombres; verificar con una prueba que provoca un error y inspecciona la salida

## 4. Calidad

- [ ] 4.1 Pasar `@axe-core/playwright` en ambos temas; verificar cero violaciones graves o críticas (UI-01, UI-02)
- [ ] 4.2 Medir con Lighthouse CI en móvil; verificar rendimiento 90 o más en `/b/barberia-a`
