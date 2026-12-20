# Tasks

## 1. Esquema y restricciones

- [ ] 1.1 Crear la migración con las tablas, restricciones e índices de `docs/02-arquitectura-y-datos.md` (incluida `audit_log`); verificar con `supabase db reset` sin errores
- [ ] 1.2 Agregar el trigger de saldo y revocar update y delete sobre los movimientos; verificar con pruebas pgTAP de PT-06 y de inmutabilidad del libro
- [ ] 1.3 Escribir pruebas pgTAP de restricciones (slug, color, rangos, teléfono, unicidad, idempotencia); verificar que `supabase test db` pasa

## 2. Permisos y RLS

- [ ] 2.1 Crear `is_member` e `is_platform_admin` con `search_path` fijo; verificar con pruebas pgTAP por rol
- [ ] 2.2 Activar RLS y crear las políticas de cada tabla según la matriz de `docs/02-arquitectura-y-datos.md`; verificar que ninguna tabla queda sin RLS con una consulta al catálogo
- [ ] 2.3 Escribir las pruebas pgTAP RLS-01 a RLS-13 de `docs/06-plan-de-pruebas.md`; verificar que pasan en verde
- [ ] 2.4 Escribir la prueba de log de auditoría (solo lectura para dueño y admin, sin edición); verificar que pasa

## 3. Datos de prueba

- [ ] 3.1 Crear `supabase/seed.sql` con las barberías A y B, los usuarios de cada rol y clientes ficticios según `docs/06-plan-de-pruebas.md`; verificar que `supabase db reset` lo carga
- [ ] 3.2 Agregar la consulta de invariante contable SEC-06 como prueba pgTAP; verificar que devuelve cero filas con el seed

## 4. Documentación

- [ ] 4.1 Documentar en el README cómo correr las pruebas de base de datos y cómo agregar migraciones; verificar siguiendo los pasos desde cero
