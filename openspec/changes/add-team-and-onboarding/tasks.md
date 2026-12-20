# Tasks

## 1. Servidor

- [ ] 1.1 Crear la tabla de invitaciones (token hasheado, rol, vencimiento, uso) y sus políticas; verificar con pruebas pgTAP de aislamiento
- [ ] 1.2 Implementar las funciones de invitar, aceptar, cambiar rol y quitar con la regla de último dueño; verificar con pruebas pgTAP de cada caso
- [ ] 1.3 Implementar `create_shop` con slug único, reservados y valores iniciales; verificar con pruebas de colisión y de slug reservado
- [ ] 1.4 Crear la tabla de administradores de plataforma y las funciones de pausa y reactivación con auditoría; verificar que un dueño común no puede ejecutarlas

## 2. Interfaz

- [ ] 2.1 Construir el asistente de cinco pasos con progreso y valores sugeridos; verificar con un e2e de alta completa y otro omitiendo premios
- [ ] 2.2 Construir la pantalla de equipo (invitar, cambiar rol, quitar); verificar con e2e de dueño y que el barbero no la ve
- [ ] 2.3 Construir la pantalla de aceptación de invitación con los casos de vencida, usada y email distinto; verificar con un e2e por caso
- [ ] 2.4 Construir `/admin` con listado y pausa; verificar con un e2e y que no aparecen datos personales de clientes

## 3. Protección y entrega de emails

- [ ] 3.1 Integrar Turnstile y límite por origen en el alta; verificar con pruebas de límite
- [ ] 3.2 Crear la interfaz de envío de emails con modo desarrollo que no envía nada real; verificar que las pruebas no contactan servicios externos
- [ ] 3.3 Documentar en `docs/` los pasos para configurar un proveedor real de email y dominio (SPF, DKIM); el agente SHALL pedir confirmación antes de crear cuentas o configurar el proveedor
