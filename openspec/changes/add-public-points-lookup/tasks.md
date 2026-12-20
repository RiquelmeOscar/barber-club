# Tasks

## 1. Teléfonos

- [ ] 1.1 Implementar `phone.ts` con `libphonenumber-js` (país AR, salida E.164) y un esquema `zod`; verificar con pruebas unitarias PH-01 a PH-07
- [ ] 1.2 Compartir la misma lógica con las funciones de servidor sin duplicar código; verificar con una prueba que compara los resultados del cliente y del servidor
- [ ] 1.3 Probar PH-08 y la consulta con distinto formato contra la base local; verificar que se encuentra un solo cliente

## 2. Consulta pública

- [ ] 2.1 Implementar `get_public_shop(slug)` con solo datos públicos; verificar que el resultado no contiene datos de clientes ni de miembros
- [ ] 2.2 Implementar la función `public-lookup` con respuesta mínima y tiempos parejos; verificar con LKP-01, LKP-02, LKP-05 y LKP-06 (esquema de respuesta) y medir el tiempo con y sin cliente existente
- [ ] 2.3 Implementar los límites por IP y por teléfono y el registro de intentos con hashes; verificar con LKP-03
- [ ] 2.4 Integrar Turnstile tras 3 fallos (verificador simulado en pruebas); verificar con LKP-04
- [ ] 2.5 Agregar la tarea de purga de intentos con más de 30 días; verificar con una prueba que usa fechas antiguas
- [ ] 2.6 Probar la consulta en barbería pausada; verificar que devuelve puntos e indicador de pausa

## 3. Cierre

- [ ] 3.1 Documentar los límites y las variables (`TURNSTILE_SECRET_KEY`) en el README y `.env.example`; verificar que las pruebas de integración corren con la configuración documentada
