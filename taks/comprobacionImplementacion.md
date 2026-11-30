# Prompt 11 — Validación CRUD integral de Pathfinder

El proceso de inicialización Docker Compose fue corregido. Actualmente existen datos seed en las bases de datos de auth, rutas y buses.

Quiero realizar una validación funcional integral del sistema utilizando exclusivamente los servicios reales levantados mediante Docker Compose.

## 1. Autenticación y autorización

Verificar:

- Login administrador.
- Login usuario normal.
- Consulta `me`.
- Acceso a operaciones públicas.
- Acceso a operaciones administrativas.
- Rechazo de operaciones administrativas para usuarios normales.
- Logout.

Utilizar los usuarios existentes del seed. No crear usuarios innecesarios.

## 2. Ciudades

Verificar las operaciones disponibles en el contrato GraphQL:

- Listar ciudades.
- Consultar ciudad por ID.
- Filtrar ciudades.
- Crear ciudad.
- Actualizar ciudad.
- Eliminar ciudad.

Las operaciones de escritura deben ejecutarse con el administrador.

Crear un registro de prueba identificable y eliminarlo al finalizar, si el flujo lo permite.

## 3. Rutas

Verificar:

- Listar rutas.
- Consultar ruta por ID.
- Crear ruta.
- Actualizar ruta.
- Eliminar ruta.

Utilizar ciudades existentes del seed.

No inventar campos ni operaciones. Consultar primero el SDL y los contratos reales.

## 4. Buses y conductores

Verificar:

- Listar buses.
- Consultar bus por ID.
- Listar conductores.
- Consultar conductor por ID.
- Crear conductor.
- Crear bus.
- Actualizar bus.
- Cambiar estado del bus.

Comprobar que los reply topics Kafka funcionan correctamente.

## 5. Viajes

Verificar:

- Listar viajes.
- Consultar viaje por ID.
- Crear viaje.
- Actualizar viaje.

Utilizar rutas y buses existentes, respetando todas las relaciones y restricciones del modelo.

## 6. Integración MCP

No inventar credenciales.

Si las variables necesarias están configuradas:

- Comprobar `/health`.
- Ejecutar una optimización real.
- Verificar la respuesta.
- Comprobar la propagación del correlationId.

Si faltan credenciales, informar exactamente cuáles faltan y no simular una optimización exitosa.

## 7. CorrelationId

Para cada operación:

- Enviar un `x-correlation-id` identificable.
- Comprobar que el BFF lo devuelve.
- Comprobar su propagación a Kafka, gRPC o HTTP según corresponda.
- Revisar los logs de los microservicios.

No declarar propagación completa si no hay evidencia.

## 8. Integridad y limpieza

- No eliminar datos seed.
- No eliminar volúmenes.
- Identificar los registros creados durante las pruebas.
- Limpiar solamente los registros de prueba.
- Verificar que los datos iniciales siguen existiendo después de las pruebas.
- No modificar contratos ni lógica de negocio para conseguir que las pruebas pasen.

## 9. Informe final

Presentar una tabla con:

| Operación | Transporte | Usuario | Resultado | CorrelationId |
|---|---|---|---|---|

Distinguir claramente entre:

- PASO.
- FALLÓ.
- BLOQUEADO.
- NO IMPLEMENTADO.
- NO PROBADO.

Indicar qué operaciones CRUD funcionan realmente y cuáles siguen pendientes.

Ejecutar pruebas unitarias y build al finalizar.