### PROMPT 3 — Unificar errores externos mediante AppError

Actúa como un arquitecto backend senior especializado en NestJS, GraphQL, gRPC, Kafka y sistemas distribuidos.
Ejecuta las instrucciones de `taks/allprompts.md`
Necesito estandarizar el manejo de errores en `pathfinder-bff-gateway`.

La auditoría recomienda traducir todos los errores externos a `AppError` y garantizar mensajes en español y `correlationId` en las respuestas GraphQL.

### Paso 1: inspección

Revisa:

- Implementación actual de `AppError`.
- Filtros y excepciones GraphQL.
- Interceptores.
- Guards.
- Clientes gRPC.
- Productores y consumidores Kafka.
- Integración MCP.
- Middleware o mecanismo de generación de `correlationId`.

Identifica qué errores actualmente escapan sin normalización.

### Paso 2: unificar errores

Define una estrategia centralizada para convertir errores externos en `AppError`.

Debe contemplar:

- Errores de validación.
- Errores de autenticación.
- Errores de autorización.
- Recursos inexistentes.
- Conflictos.
- Servicios externos no disponibles.
- Timeouts.
- Errores de comunicación gRPC.
- Errores Kafka.
- Errores del servidor MCP.
- Errores internos inesperados.

Conserva información técnica útil en los logs, pero evita exponer detalles internos al cliente.

### Paso 3: mensajes GraphQL

Garantiza que las respuestas de error:

- Tengan mensajes en español.
- Incluyan un código de error estable.
- Incluyan `correlationId`.
- Mantengan una estructura uniforme.
- No expongan stack traces, secretos ni información interna.

Utiliza las extensiones GraphQL apropiadas para transportar código y metadatos.

No dependas únicamente del texto del mensaje para identificar el error.

### Paso 4: correlación

Verifica que el `correlationId`:

1. Se genere si no llega uno en la petición.
2. Se propague a las llamadas externas cuando corresponda.
3. Se mantenga durante el ciclo de la petición.
4. Aparezca en logs.
5. Aparezca en las respuestas GraphQL de error.

No generes identificadores diferentes para una misma operación sin una razón técnica.

### Paso 5: pruebas

Agrega pruebas unitarias e integración para los distintos tipos de errores.

Comprueba que cada error externo se traduzca a la categoría correspondiente de `AppError`.

### Restricciones

- No conviertas todos los errores en INTERNAL_SERVER_ERROR.
- No pierdas el código original cuando sea necesario para el mapeo.
- No expongas detalles técnicos sensibles.
- No dupliques lógica de traducción en cada resolver.
- Mantén la compatibilidad con las operaciones GraphQL existentes.

### Entregables

- Diseño de la jerarquía de errores.
- Archivos modificados.
- Tabla de mapeo entre errores externos y `AppError`.
- Ejemplos de respuestas GraphQL.
- Pruebas ejecutadas.