# Spec Delta

## Purpose

Define la base del repositorio: estructura, scripts, entorno local, integración continua y manejo de secretos, para que el resto del sistema se construya con pruebas desde el primer día.

## ADDED Requirements

### Requirement: Scripts estándar del repositorio
El repositorio SHALL ofrecer los scripts `dev`, `typecheck`, `lint`, `test`, `build` y `e2e` desde la raíz, y SHALL funcionar a partir de un clon limpio con `pnpm install`.

#### Scenario: Clon limpio
- **WHEN** una persona clona el repositorio y ejecuta `pnpm install && pnpm test && pnpm build`
- **THEN** los tres comandos terminan sin errores

### Requirement: Entorno local reproducible
El repositorio SHALL permitir levantar la base de datos local con la CLI de Supabase y reiniciarla con las migraciones y el seed mediante un único comando.

#### Scenario: Reinicio de la base local
- **WHEN** se ejecuta `supabase db reset`
- **THEN** la base queda con todas las migraciones aplicadas y el seed cargado

### Requirement: Integración continua obligatoria
El sistema de CI SHALL ejecutar typecheck, lint, pruebas unitarias y build en cada pull request, y un pull request con algún paso en rojo SHALL NOT poder mezclarse.

#### Scenario: Pull request con prueba fallida
- **WHEN** un pull request tiene una prueba unitaria en rojo
- **THEN** el pipeline falla y el pull request queda bloqueado

### Requirement: Secretos fuera del repositorio
El repositorio SHALL NOT contener secretos ni claves de servicio, SHALL incluir un `.env.example` con todas las variables necesarias sin valores reales, y el CI SHALL escanear el historial en busca de secretos.

#### Scenario: Secreto detectado
- **WHEN** un commit incluye una clave que parece un secreto
- **THEN** el paso de escaneo de secretos falla y el pull request queda bloqueado

#### Scenario: Variables documentadas
- **WHEN** una persona nueva prepara su entorno
- **THEN** encuentra en `.env.example` el nombre de cada variable requerida
