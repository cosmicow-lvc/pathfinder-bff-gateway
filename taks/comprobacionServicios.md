# Prompt 9 — Validación funcional integral de Pathfinder

La infraestructura ya fue levantada mediante Docker Compose y existen pruebas reales de comunicación entre:

- BFF y ms-auth mediante gRPC.
- BFF y ms-rutas mediante Kafka request/reply.
- BFF y MCP mediante HTTP, aunque la operación de optimización sigue bloqueada por credenciales.

Necesito realizar ahora una validación funcional de las operaciones disponibles.

## 1. Autenticación

Verifica mediante GraphQL:

- Registro.
- Login.
- Consulta del usuario autenticado (`me`).
- Refresh token.
- Logout.
- Validación de roles y permisos.

Comprueba que las operaciones lleguen realmente a ms-auth mediante gRPC.

No consideres suficiente una respuesta simulada.

## 2. Rutas y ciudades

Verifica las operaciones realmente disponibles en el contrato GraphQL:

- Listar ciudades.
- Consultar una ciudad.
- Crear una ciudad.
- Actualizar una ciudad, si está implementada.
- Eliminar una ciudad, si está implementada.
- Listar rutas.
- Consultar una ruta.
- Crear una ruta.
- Eliminar una ruta, si está implementada.
- Listar viajes.
- Consultar un viaje.
- Crear un viaje.
- Actualizar un viaje, si está implementado.

Verifica que las operaciones lleguen a ms-rutas mediante Kafka.

## 3. Buses y conductores

Verifica las operaciones realmente disponibles:

- Listar buses.
- Consultar buses, si existe la operación.
- Crear buses.
- Cambiar el estado de un bus.
- Listar conductores.
- Crear conductores.

Verifica que las operaciones lleguen a ms-buses mediante Kafka.

## 4. MCP Optimizer

Revisa la configuración de:

- MCP_API_TOKEN.
- ANTHROPIC_API_KEY.
- ANTHROPIC_MODEL.

No inventes credenciales ni las escribas en el repositorio.

Si las variables no están configuradas, deja documentado cómo configurarlas localmente y no declares exitosa la optimización.

Cuando estén disponibles, ejecuta una solicitud real de optimización con datos válidos.

## 5. CorrelationId

Comprueba que el identificador se conserve en las solicitudes entre BFF y microservicios.

Verifica:

- Header HTTP recibido.
- Propagación hacia los servicios.
- Correlación de logs.
- Respuesta GraphQL.
- Manejo de errores.

No afirmes propagación completa si solamente se verificó el header HTTP del BFF.

## 6. Pruebas y resultados

Para cada operación indica:

- Operación ejecutada.
- Servicio involucrado.
- Transporte utilizado.
- Resultado HTTP.
- Resultado GraphQL.
- Resultado del microservicio.
- CorrelationId.
- Estado de la prueba.

Si una operación no existe en el contrato o en el microservicio, documenta esa ausencia sin inventarla.

## Restricciones

- Utiliza los servicios reales levantados en Docker.
- No reemplaces servicios por mocks.
- No modifiques contratos ni lógica de negocio para hacer pasar las pruebas.
- No elimines operaciones.
- No utilices datos de producción.
- Utiliza datos de prueba identificables y elimina únicamente los registros creados por estas pruebas cuando sea seguro hacerlo.
- No expongas tokens ni contraseñas en los informes.

## Entrega

Genera un informe final con una matriz de funcionalidades probadas, resultados, errores y operaciones pendientes.

No declares Pathfinder completamente integrado mientras existan operaciones críticas sin verificar.