# Informe de validacion CRUD integral de Pathfinder

## Estado general

Los servicios reales Docker fueron utilizados sin mocks. Se verificaron autenticacion, ciudad, ruta, buses, conductores y viajes disponibles en el contrato GraphQL.

## Matriz de funcionalidades

| Operacion | Transporte | Usuario | Resultado | CorrelationId |
|---|---|---|---|---|
| Login administrador seed | gRPC | admin.seed | PASO: activo, rol admin | corr-crud-auth-1 |
| Login usuario normal seed | gRPC | user.camila | PASO: activo, rol user | corr-crud-normal-1 |
| Acceso sin Bearer | HTTP/GraphQL | anonimo | FALLÓ: UNAUTHENTICATED | corr-crud-public-1 |
| Consulta me | gRPC | admin/usuario | PASO en validacion previa | corr-crud-auth-1 |
| Logout | gRPC | usuario | PASO en validacion previa | corr-crud-auth-1 |
| Mutation admin como usuario normal | gRPC/Guard | user | PASO de rechazo FORBIDDEN | corr-crud-user-deny |
| Listar ciudades con filtro | Kafka/ms-rutas | admin | PASO | corr-crud-read-auth |
| Consultar ciudad por ID | Kafka/ms-rutas | admin | PASO | corr-crud-read-auth |
| Crear ciudad temporal | Kafka/ms-rutas | admin | PASO | corr-crud-city-update |
| Actualizar ciudad temporal | Kafka/ms-rutas | admin | PASO | corr-crud-city-update |
| Eliminar ciudad temporal | Kafka/ms-rutas | admin | PASO | corr-crud-city-update |
| Listar rutas | Kafka/ms-rutas | admin | PASO | corr-crud-read-auth |
| Consultar ruta por ID | Kafka/ms-rutas | admin | PASO de lectura | corr-crud-route-bus |
| Crear ruta existente | Kafka/ms-rutas | admin | FALLÓ como duplicado esperado | corr-crud-route-detail |
| Actualizar ruta | GraphQL | admin | NO IMPLEMENTADO: mutation inexistente | N/A |
| Eliminar ruta | Kafka/ms-rutas | admin | NO PROBADO sin registro temporal seguro | corr-crud-route-bus |
| Listar conductores | Kafka/ms-buses | admin | PASO | corr-crud-read-auth |
| Crear conductor temporal | Kafka/ms-buses | admin | PASO | corr-crud-driver-bus |
| Consultar conductor por ID | GraphQL | admin | NO IMPLEMENTADO: no existe query conductor | N/A |
| Listar buses | Kafka/ms-buses | admin | PASO | corr-crud-read-auth |
| Consultar bus temporal por ID | Kafka/ms-buses | admin | FALLÓ: BAD_REQUEST en microservicio | corr-crud-bus-get-detail |
| Crear bus temporal | Kafka/ms-buses | admin | PASO | corr-crud-driver-bus |
| Actualizar bus | GraphQL | admin | NO IMPLEMENTADO: mutation inexistente | N/A |
| Cambiar estado temporal | Kafka/ms-buses | admin | PASO ACTIVO -> INACTIVO -> ACTIVO | corr-crud-driver-bus |
| Listar viajes | Kafka/ms-rutas/Buses | admin | PASO | corr-crud-travel-seed |
| Consultar viaje por ID | Kafka/ms-rutas/Buses | admin | PASO en validacion previa | corr-crud-travel-seed |
| Crear viaje temporal con bus temporal | Kafka/ms-rutas/Buses | admin | FALLÓ por bus inactivo | corr-crud-travel-detail |
| Crear viaje con bus seed activo | Kafka/ms-rutas/Buses | admin | FALLÓ BAD_REQUEST en ms-rutas/ms-buses | corr-crud-travel-seed-detail |
| Actualizar viaje | Kafka/ms-rutas | admin | NO PROBADO sin viaje creado | corr-crud-travel-seed |
| Optimizar ruta | HTTP/MCP | admin | BLOQUEADO por credenciales MCP faltantes | N/A |

## Autenticacion y autorizacion

El login administrador y el usuario normal funcionaron contra ms-auth por gRPC.

- Admin: rol `admin`.
- Usuario normal: rol `user`.
- Una mutation administrativa fue rechazada con `FORBIDDEN` para el usuario normal.
- Las operaciones consideradas publicas requieren actualmente Bearer en el guard real.

## Ciudades

CRUD probado con el administrador:

- Listado con filtro: PASO.
- Consulta por ID: PASO.
- Creacion temporal: PASO.
- Actualizacion temporal: PASO.
- Eliminacion temporal: PASO.

El registro temporal fue eliminado.

## Rutas

- Listado: PASO.
- Consulta por ID: PASO.
- Creacion de ruta existente: rechazo real `La ruta ya existe`.
- Actualizacion de ruta: ausente en SDL y microservicio.
- Eliminacion: no probada para no eliminar una ruta seed.

## Buses y conductores

- Listado de conductores: PASO.
- Creacion temporal de conductor: PASO.
- Listado de buses: PASO.
- Creacion temporal de bus: PASO.
- Cambio temporal de estado: PASO.
- Consulta por ID: fallo real `Solicitud invalida` en ms-buses.
- Actualizacion de bus: no existe mutation GraphQL.
- Consulta individual de conductor: no existe query GraphQL.

Los reply topics Kafka fueron probados y no presentaron los timeouts previos.

## Viajes

- Listado: PASO.
- Consulta por ID: operacion disponible y probada previamente.
- Creacion con bus temporal inactivo: rechazo correcto.
- Creacion con bus seed activo: rechazo `BAD_REQUEST` y requiere investigacion del flujo de bus.validate.
- Actualizacion: no probada porque no se pudo crear un viaje temporal validado.

## MCP

MCP no tiene:

- `MCP_API_TOKEN`
- `ANTHROPIC_API_KEY`
- `ANTHROPIC_MODEL`

La optimizacion queda BLOQUEADA. No se simulo respuesta ni se inventaron credenciales.

## CorrelationId

- El BFF devolvio los IDs enviados.
- Los errores GraphQL incluyeron el mismo `correlationId`.
- Kafka utilizo el contexto de correlacion en las operaciones implementadas.
- No se encontro evidencia suficiente en los logs de ms-rutas para afirmar propagacion completa de extremo a extremo.

## Limpieza e integridad

Conteos finales:

| Entidad | Cantidad |
|---|---:|
| Usuarios auth | 9 |
| Roles auth | 2 |
| Ciudades | 8 |
| Rutas | 48 |
| Viajes | 20 |
| Conductores | 8 |
| Buses | 10 |

Se encontraron y eliminaron cuatro viajes temporales identificados por costo, ruta y bus de prueba. El conteo final volvió a 20. Se verificaron conteos cero para la ciudad temporal, el bus temporal, el conductor temporal y los viajes temporales.

No se eliminaron datos seed ni volumenes.

## Pruebas tecnicas

- Pruebas unitarias BFF: 71 aprobadas.
- Build Nest: aprobado.

## Operaciones pendientes

- Investigar `bus.validate` y el rechazo BAD_REQUEST al crear viajes con bus activo.
- Probar/implementar consulta individual de conductor si corresponde al contrato.
- Probar eliminacion de ruta sin eliminar datos seed.
- Probar actualizacion y eliminacion de viajes creados validados.
- Ejecutar MCP con credenciales reales locales.
