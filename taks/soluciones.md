# Prompt 12 — Diagnóstico y corrección de Pathfinder + integración real MCP

Necesito continuar con la integración de Pathfinder. La infraestructura Docker Compose está levantada, los seeds funcionan y se han probado operaciones reales de autenticación, ciudades, rutas, buses, conductores y viajes.

El objetivo es resolver los errores funcionales pendientes y, especialmente, conseguir ejecutar una optimización real mediante MCP.

IMPORTANTE:
- Trabajar con los servicios reales de Docker Compose.
- No utilizar mocks.
- No inventar credenciales.
- No imprimir contraseñas, tokens ni claves API en logs o informes.
- No modificar contratos para ocultar errores.
- Antes de modificar código, investigar la causa real de cada problema.
- Preservar los datos seed y los volúmenes.

# PARTE 1. INVESTIGAR LAS CREDENCIALES MCP

En `pathfinder-infra` ya se configuraron las credenciales de MCP. Sin embargo, las validaciones anteriores indican que dentro del entorno de ejecución faltan:

- `MCP_API_TOKEN`
- `ANTHROPIC_API_KEY`
- `ANTHROPIC_MODEL`

No asumir que las credenciales realmente faltan. Investigar por qué no están llegando al contenedor.

Inspeccionar:

- `pathfinder-infra/.env`
- `pathfinder-infra/.env.example`
- `pathfinder-infra/docker-compose.yml`
- `pathfinder-infra/docker-compose.build.yml`
- `pathfinder-infra/scripts/deploy.sh`
- Dockerfile de mcp-optimizer.
- Código de configuración y validación de variables de entorno de mcp-optimizer.
- Configuración de `MCP_OPTIMIZER_URL` en el BFF.

Comprobar:

1. Qué archivo de entorno carga realmente `deploy.sh`.
2. Si Docker Compose utiliza correctamente `env_file` o `environment`.
3. Si los nombres de las variables coinciden exactamente.
4. Si las variables están disponibles dentro del contenedor.
5. Si existen valores vacíos que sobrescriben variables válidas.
6. Si las variables están configuradas para el servicio equivocado.
7. Si el servicio necesita recrearse para recibir los cambios.
8. Si `MCP_API_TOKEN` es utilizado por el BFF, por MCP o por ambos, según el código real.
9. Si el BFF envía correctamente el token requerido al servicio MCP.
10. Si `ANTHROPIC_MODEL` corresponde al formato esperado por la implementación actual.

Para verificar la presencia de las variables, mostrar únicamente si están configuradas o no. Nunca mostrar sus valores.

No imprimir el contenido completo de `.env`, ni utilizar comandos que expongan las claves en el informe.

# PARTE 2. CORREGIR LA CONFIGURACIÓN MCP

Si se encuentra un problema en la carga de variables:

- Corregir la configuración de Docker Compose.
- Corregir `deploy.sh` si no carga el archivo correcto.
- Corregir la configuración del BFF si no envía la autenticación esperada.
- Corregir la configuración de mcp-optimizer si utiliza nombres incorrectos.
- Mantener las credenciales fuera del repositorio.
- Asegurar que `.env` esté excluido de Git.
- Mantener `.env.example` con nombres de variables y valores de ejemplo no sensibles.
- No reemplazar credenciales reales por valores ficticios.

Recrear únicamente los servicios necesarios para aplicar la configuración. No eliminar volúmenes.

# PARTE 3. PROBAR MCP DIRECTAMENTE

Una vez corregida la configuración, probar el servicio directamente desde Docker.

Verificar:

1. Health check.
2. Autenticación del endpoint.
3. Validación de entrada.
4. Comunicación con el proveedor Anthropic.
5. Respuesta de optimización.
6. Manejo de errores.
7. CorrelationId.

Ejecutar una optimización real utilizando datos válidos existentes en Pathfinder.

No considerar suficiente que `/health` responda HTTP 200.

No considerar suficiente que el endpoint acepte la solicitud.

La prueba debe demostrar que se ejecutó realmente el proceso de optimización y que se recibió una respuesta válida del proveedor.

Si el servicio utiliza una API externa y falla:

- Identificar si es un error de autenticación.
- Identificar si es un modelo inválido.
- Identificar si existe un problema de conectividad.
- Identificar si la solicitud tiene un formato incorrecto.
- Identificar si existe un error en el código de integración.

No realizar reintentos ilimitados ni generar solicitudes innecesarias que puedan producir costos.

# PARTE 4. PROBAR MCP A TRAVÉS DEL BFF

Una vez que la prueba directa funcione, validar la integración completa:

Frontend/BFF → MCP Optimizer → Anthropic.

Utilizar la operación GraphQL real definida en el SDL.

Comprobar:

- Que el usuario administrador pueda ejecutar la operación.
- Que el BFF envíe los datos correctos.
- Que la autenticación entre BFF y MCP funcione.
- Que MCP procese la solicitud.
- Que la respuesta vuelva al BFF.
- Que GraphQL devuelva el resultado esperado.
- Que los errores se traduzcan correctamente.

Utilizar ciudades y rutas existentes del seed.

No utilizar IDs inventados.

Si el algoritmo requiere datos adicionales, revisar primero el contrato y los modelos existentes.

# PARTE 5. INVESTIGAR EL ERROR bus.validate

En la última validación, crear un viaje con un bus seed activo terminó en `BAD_REQUEST`.

Investigar:

- Implementación de `bus.validate`.
- Mensaje Kafka utilizado.
- Payload enviado por ms-rutas.
- Payload esperado por ms-buses.
- Reply topic.
- Validaciones de estado del bus.
- Identificadores utilizados para buscar el bus.
- Conversión y validación de tipos.
- Manejo de errores entre ambos microservicios.

Comparar el payload real con el contrato del consumidor.

Determinar por qué un bus activo y existente es rechazado.

Corregir el problema en el microservicio responsable, sin desactivar validaciones legítimas.

Después:

1. Crear un viaje temporal con un bus activo existente.
2. Consultar el viaje creado.
3. Actualizarlo si el contrato lo permite.
4. Eliminar únicamente el registro temporal.
5. Verificar que los 20 viajes seed originales continúan existiendo.

# PARTE 6. INVESTIGAR CONSULTA INDIVIDUAL DE BUS

La consulta individual de bus devuelve `BAD_REQUEST`, aunque la lista de buses funciona.

Investigar:

- Resolver GraphQL.
- DTO y validaciones.
- Contrato Kafka.
- Payload enviado.
- Handler de ms-buses.
- Tipo y formato del ID.
- Respuesta del microservicio.

Determinar si el problema está en el BFF o en ms-buses.

Corregirlo y probar la consulta con un ID real obtenido del listado de buses.

# PARTE 7. AUDITAR OPERACIONES GRAPHQL AUSENTES

El último informe indicó que no existen algunas operaciones:

- Actualizar ruta.
- Consultar conductor individual.
- Actualizar bus.
- Actualizar viaje.

Inspeccionar los contratos GraphQL y los microservicios correspondientes.

Para cada operación indicar:

- Si existe en el microservicio.
- Si existe en Kafka o gRPC.
- Si existe en el BFF.
- Si falta únicamente el resolver.
- Si falta la implementación completa.

No implementar operaciones nuevas automáticamente.

Si la funcionalidad ya existe en el microservicio y falta exponerla, preparar una integración coherente con los contratos existentes.

Si no existe, documentar la ausencia y proponer la implementación necesaria.

No crear contratos ficticios.

# PARTE 8. REVISAR OPERACIONES PÚBLICAS

En el informe anterior, una consulta considerada pública devolvió `UNAUTHENTICATED` sin Bearer.

Investigar si:

- La operación debe ser pública realmente.
- El SDL o la documentación la clasifican como pública.
- El AuthGuard se aplica globalmente.
- Existe metadata para excluir operaciones públicas.
- La configuración del frontend coincide con las reglas del BFF.

No eliminar controles de seguridad para hacer pasar la prueba.

Si la operación debe ser pública, corregir la autorización respetando el diseño RBAC.

Si debe requerir autenticación, corregir su clasificación y documentación.

# PARTE 9. VALIDACIÓN FINAL

Ejecutar pruebas reales mediante Docker Compose.

Matriz mínima:

| Prueba | Resultado esperado |
|---|---|
| MCP health | HTTP 200 |
| MCP autenticación | Correcta |
| MCP optimización directa | Respuesta real |
| MCP optimización mediante BFF | Respuesta GraphQL válida |
| CorrelationId MCP | Propagación comprobada |
| Crear viaje con bus activo | Correcto |
| Consultar bus por ID | Correcto |
| Consultar ciudades | Correcto |
| Consultar rutas | Correcto |
| Consultar buses | Correcto |
| Consultar conductores | Correcto |
| Consultar viajes | Correcto |

Ejecutar también:

- Pruebas unitarias de los servicios modificados.
- Build de NestJS.
- Validación de Docker Compose.
- Pruebas de integración disponibles.

# PARTE 10. INFORME FINAL

Entregar:

1. Causa exacta por la que las credenciales MCP no llegaban al servicio.
2. Confirmación de presencia de cada variable, sin mostrar sus valores.
3. Archivos modificados.
4. Resultado de la optimización directa.
5. Resultado de la optimización mediante BFF.
6. Confirmación de comunicación real con Anthropic.
7. Corrección de bus.validate.
8. Corrección de consulta individual de bus.
9. Estado de las operaciones GraphQL ausentes.
10. Resultado de las pruebas.
11. Problemas que siguen pendientes.

Distinguir claramente entre PASO, FALLÓ, BLOQUEADO y NO IMPLEMENTADO.

No declarar MCP operativo si únicamente funciona `/health`. La integración debe demostrar una optimización real.