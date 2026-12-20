# Tasks

## 1. Acceso

- [ ] 1.1 Implementar `/login` con link mágico y las rutas protegidas del panel; verificar con un e2e de sesión, redirección y cierre de sesión
- [ ] 1.2 Mostrar el mensaje de falta de acceso a usuarios de otra barbería; verificar con un e2e con `barber-a` abriendo B

## 2. Caja

- [ ] 2.1 Construir la búsqueda por teléfono y el formulario de alta con consentimiento; verificar con un e2e de alta de cliente nuevo y de consentimiento sin marcar
- [ ] 2.2 Implementar "Corte realizado" con clave de idempotencia por intento y botón bloqueado en curso; verificar con UI-03 (doble toque)
- [ ] 2.3 Implementar el canje con confirmación de 4 segundos; verificar con UI-04
- [ ] 2.4 Implementar el ajuste manual y la anulación visibles solo para dueños; verificar con UI-05 y con una prueba que un barbero no los ve
- [ ] 2.5 Mostrar avisos claros para cada código de error del servidor; verificar con pruebas de componente por código

## 3. Clientes y Actividad

- [ ] 3.1 Construir la lista de clientes con búsqueda por nombre o teléfono y el botón Abrir; verificar con un e2e
- [ ] 3.2 Construir Actividad con suscripción en vivo y sin recrear campos mientras se escribe; verificar con UI-07

## 4. Ajustes

- [ ] 4.1 Construir el formulario de apariencia y reglas con validaciones del servidor; verificar con pruebas de rango y de color
- [ ] 4.2 Construir el editor de premios (0 a 20, opcionales) y de servicios (hasta 30); verificar con un e2e que quita todos los premios y revisa la vista del cliente
- [ ] 4.3 Implementar pausa y archivado con confirmación; verificar que los movimientos se bloquean y la consulta pública sigue funcionando

## 5. Calidad

- [ ] 5.1 Pasar axe y las pruebas móviles (UI-01, UI-06) sobre el panel; verificar cero violaciones graves
- [ ] 5.2 Probar el flujo completo alta, corte y canje en Chromium y WebKit móvil; verificar que pasa en CI
