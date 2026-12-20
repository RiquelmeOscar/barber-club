# Tasks

## 1. Entornos y variables

- [ ] 1.1 Documentar los entornos y crear `.env.example` completo; verificar con una prueba que todas las variables usadas aparecen en el ejemplo
- [ ] 1.2 Pedir confirmación al responsable y luego crear los proyectos de pruebas y producción; verificar que usan claves distintas

## 2. Pipeline

- [ ] 2.1 Crear el flujo de CI con tipos, lint, unitarias, pgTAP y e2e; verificar que un cambio con prueba rota queda bloqueado
- [ ] 2.2 Agregar detección de secretos; verificar con un secreto de prueba que el pipeline falla
- [ ] 2.3 Crear el despliegue a pruebas por rama y el de producción con aprobación manual; verificar con un despliegue de ensayo

## 3. Seguridad y operación

- [ ] 3.1 Configurar las cabeceras de seguridad y el HTTPS; verificar con una prueba automática sobre el entorno de pruebas
- [ ] 3.2 Configurar el monitoreo con filtro de datos personales; verificar provocando un error con un teléfono y revisando el evento
- [ ] 3.3 Configurar los respaldos y ensayar una restauración; documentar el procedimiento en `docs/`

## 4. Humo y piloto

- [ ] 4.1 Escribir la prueba de humo posterior al despliegue; verificar que falla si la vista pública no responde
- [ ] 4.2 Preparar el plan del piloto con criterios de éxito y de pausa, el texto de consentimiento y la política revisada; verificar la lista de comprobación con el responsable antes de empezar
- [ ] 4.3 Redactar el informe del piloto con métricas e incidentes; verificar que incluye la decisión de ampliar o ajustar
