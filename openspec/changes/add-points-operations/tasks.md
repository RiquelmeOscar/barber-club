# Tasks

## 1. Alta de clientes

- [ ] 1.1 Implementar `register_customer` con consentimiento, teléfono normalizado, bienvenida e invitador opcional; verificar con las pruebas pgTAP REG-01 a REG-04, PH-08 y REF-05
- [ ] 1.2 Definir los códigos de error estables como tipo compartido y documentarlos en `docs/02-arquitectura-y-datos.md`; verificar que cada código tiene al menos una prueba

## 2. Visitas y referidos

- [ ] 2.1 Implementar `add_visit` con bloqueo de fila, cooldown, forzado por dueño e idempotencia; verificar con VIS-01 a VIS-05 y PT-01, PT-02
- [ ] 2.2 Agregar la acreditación de referidos en la primera visita; verificar con REF-01 a REF-04 y REF-06
- [ ] 2.3 Escribir pruebas de concurrencia CON-02 y CON-03 repitiéndolas 20 veces; verificar que no hay falsos fallos

## 3. Canje

- [ ] 3.1 Implementar `redeem_reward`; verificar con RED-01 a RED-04
- [ ] 3.2 Escribir la prueba CON-01 (veinte canjes simultáneos) y CON-04; verificar que el saldo coincide con el libro (SEC-06)

## 4. Correcciones y bajas

- [ ] 4.1 Implementar `adjust_points` y `void_event` con motivo, tope y reglas de saldo; verificar con pruebas de aceptación y rechazo de cada escenario
- [ ] 4.2 Implementar `anonymize_customer` con entrada de auditoría; verificar que no quedan datos personales y que los movimientos se conservan

## 5. Cierre

- [ ] 5.1 Ejecutar `supabase test db` completo y pegar el resultado en el pull request; verificar que todo está en verde
- [ ] 5.2 Documentar el cambio de regla de referidos (acreditación en la primera visita) en el README y en el pull request
