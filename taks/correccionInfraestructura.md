
Implementa las instrucciones de `taks/allprompts.md`
# Prompt 8 — Corrección de configuración e infraestructura de Pathfinder

Tenemos una auditoría de integración que identificó incompatibilidades entre el BFF, Docker Compose y los microservicios.

Necesito resolverlas antes de ejecutar las pruebas E2E reales.

## Contexto y problemas detectados

1. El BFF utiliza `AUTH_GRPC_URL=ms-auth:5000` por defecto, mientras que el Compose central configura `ms-auth:50051`.
2. El Dockerfile de ms-auth expone `8080`, por lo que todavía debe verificarse cuál es el puerto real donde escucha el servidor gRPC.
3. El BFF utiliza `MCP_OPTIMIZER_URL=http://localhost:3000` por defecto, pero dentro de Docker debería comunicarse mediante el nombre DNS del servicio.
4. Kafka debe utilizar el broker interno de Docker y no `localhost:9092` desde el contenedor del BFF.
5. Los contenedores BFF encontrados estaban configurados con `GRAPHQL_SCHEMA_ONLY=true`.
6. MCP responde correctamente en `/health`, pero su operación `/optimize` requiere `ANTHROPIC_API_KEY` y `ANTHROPIC_MODEL`.
7. Los microservicios ms-auth, ms-buses y ms-rutas no estaban disponibles durante la auditoría.

## Objetivo

Conseguir una configuración coherente y reproducible para levantar el ecosistema Pathfinder completo.

## Fase 1: Auditoría de configuración

Inspecciona:

- `pathfinder-infra/docker-compose.yml`
- `pathfinder-infra/docker-compose.build.yml`
- Dockerfiles de todos los microservicios.
- Configuración gRPC de ms-auth.
- Configuración Kafka de ms-buses y ms-rutas.
- Variables de entorno del BFF.
- Configuración del MCP Optimizer.

No supongas que los puertos configurados son los puertos reales. Comprueba dónde escucha cada aplicación.

## Fase 2: Corregir incompatibilidades

Resuelve:

- Puerto y dirección gRPC.
- URL interna de MCP.
- Dirección interna de Kafka.
- Variables de entorno.
- Redes Docker.
- Dependencias y orden de inicio.
- Configuración de PostgreSQL.
- Configuración JWT.
- Healthchecks cuando correspondan.

No inventes servicios ni métodos gRPC.

## Fase 3: Docker Compose

Prepara una configuración central que permita levantar los servicios necesarios sin duplicar contenedores ni generar conflictos de puertos.

Debe incluir los servicios reales disponibles:

- PostgreSQL.
- Kafka y sus dependencias.
- ms-auth.
- ms-buses.
- ms-rutas.
- MCP Optimizer.
- BFF.

Si algún servicio necesita una configuración o dependencia que no existe, identifica exactamente qué falta.

No combines Compose independientes a ciegas: revisa primero sus servicios, redes, volúmenes y puertos.

## Fase 4: Variables de entorno

Documenta las variables necesarias mediante archivos `.env.example`.

No escribas secretos reales en el repositorio.

No inventes credenciales ni valores de producción.

Las credenciales de Anthropic deben configurarse mediante variables de entorno locales y mantenerse fuera del control de versiones.

## Fase 5: Verificación

Después de realizar las correcciones:

1. Ejecuta la validación de configuración de Docker Compose.
2. Construye las imágenes.
3. Levanta los servicios.
4. Comprueba el estado de los contenedores.
5. Verifica conectividad entre contenedores.
6. Comprueba PostgreSQL.
7. Comprueba Kafka.
8. Comprueba gRPC.
9. Comprueba MCP.
10. Comprueba que el BFF ya no esté en modo `GRAPHQL_SCHEMA_ONLY`.

No declares una integración funcional solamente porque los contenedores estén levantados.

## Restricciones

- No modifiques la lógica de negocio sin una justificación técnica.
- No inventes endpoints, operaciones GraphQL ni métodos gRPC.
- No reemplaces servicios reales por mocks.
- No elimines pruebas existentes.
- No expongas secretos.
- Conserva el funcionamiento independiente de los microservicios.
- No afirmes que una integración está probada si solamente verificaste que un puerto está abierto.

## Entrega

Devuelve:

1. Problemas encontrados.
2. Archivos modificados.
3. Configuración final de Docker Compose.
4. Variables de entorno requeridas.
5. Comandos para levantar el ecosistema.
6. Resultados reales de las verificaciones.
7. Problemas que todavía requieren intervención manual.

Primero explica los cambios propuestos y luego aplícalos. No realices modificaciones destructivas.