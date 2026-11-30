# Prompt 7 — Validación de integración real entre microservicios

Necesito continuar con la validación del proyecto Pathfinder después de completar las pruebas unitarias, E2E aisladas, frontend y validaciones GraphQL.

Antes de continuar, implementa las instrucciones de `taks/allprompts.md`
## Contexto

Las pruebas anteriores entregaron estos resultados:

- BFF unitarias: 71 aprobadas.
- BFF E2E aislado: 1 aprobado.
- Frontend: 5 aprobadas.
- Validación GraphQL: 5 documentos válidos.
- Build del BFF: aprobado.
- Pruebas Docker del BFF: aprobadas.
- Middleware de correlación: probado.

Las únicas dependencias que no estuvieron disponibles durante la validación fueron Kafka, gRPC y MCP.

## Objetivo

Realizar una auditoría y preparar pruebas de integración reales entre el BFF y los microservicios, sin duplicar las pruebas que ya están implementadas.

## Instrucciones

1. Inspecciona la configuración actual de Docker Compose y determina cómo se levantan Kafka, gRPC y MCP.
2. Verifica qué servicios están disponibles y cuáles necesitan configuración adicional.
3. Comprueba que las direcciones, puertos, credenciales y variables de entorno utilizadas por el BFF coincidan con los servicios reales.
4. Revisa la comunicación entre el BFF y los servicios gRPC.
5. Verifica la publicación y recepción de eventos mediante Kafka.
6. Comprueba la comunicación entre el BFF y el optimizador MCP.
7. Ejecuta pruebas de integración reales para las operaciones que dependen de estas tecnologías.
8. Verifica que el `correlationId` se conserve durante las llamadas entre servicios cuando el protocolo y la implementación lo permitan.
9. Comprueba que los errores externos se traduzcan correctamente a `AppError` y que GraphQL devuelva las respuestas esperadas.
10. No modifiques funcionalidades de negocio que ya funcionan ni inventes métodos, endpoints o contratos que no existan.

## Restricciones

- No simules respuestas de Kafka, gRPC o MCP y las presentes como pruebas reales.
- No sustituyas servicios reales por mocks durante las pruebas de integración.
- Conserva las pruebas unitarias y E2E existentes.
- No elimines funcionalidades del frontend ni del BFF.
- Si una dependencia no puede levantarse, identifica exactamente qué falta y qué configuración se necesita.
- No afirmes que una prueba pasó si no se ejecutó realmente.

## Resultado esperado

Entrega un informe con:

- Servicios disponibles y estado de cada uno.
- Configuración necesaria para levantar las dependencias.
- Pruebas de integración ejecutadas.
- Resultados reales de cada prueba.
- Problemas encontrados y correcciones realizadas.
- Pruebas que continúan bloqueadas y sus motivos.
- Comandos exactos para reproducir la validación.

Primero realiza una auditoría. No hagas cambios destructivos ni modifiques contratos sin justificarlo.