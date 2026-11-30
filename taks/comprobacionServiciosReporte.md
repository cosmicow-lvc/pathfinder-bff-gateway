# Informe de validacion funcional integral de Pathfinder

## Estado general

| Area | Estado |
|---|---|
| Infraestructura | Levantada y saludable |
| Autenticacion gRPC | Operativa con pruebas reales |
| Rutas Kafka | Operativa para consultas reales; base sin datos |
| Buses Kafka | Bloqueada por configuracion de reply topics |
| MCP HTTP | Saludable; optimizacion bloqueada por credenciales |
| CorrelationId | Header y extension GraphQL verificados; propagacion integral no comprobada |

## Servicios disponibles

- BFF: `http://127.0.0.1:3100/graphql`
- ms-auth: gRPC mediante `ms-auth:8080`
- ms-rutas: Kafka
- ms-buses: Kafka
- mcp-optimizer: HTTP, estado saludable
- Kafka: disponible
- PostgreSQL auth/rutas/buses: disponible

La matriz Docker confirma que el BFF usa `AUTH_GRPC_URL=ms-auth:8080`, `KAFKA_BROKERS=kafka:29092` y `MCP_OPTIMIZER_URL=http://mcp-optimizer:3000`.

## Matriz de validacion

| Operacion | Servicio | Transporte | HTTP | GraphQL | Microservicio | CorrelationId | Estado |
|---|---|---|---|---|---|---|---|
| Register | ms-auth | gRPC | 200 | `200` de transporte; mutation exitosa | Usuario real creado | `corr-auth-375886` | PASO |
| Login | ms-auth | gRPC | 200 | Access y refresh reales | Sesion real creada | `corr-auth-verify-375886` | PASO |
| Me | ms-auth | gRPC ValidateToken | 200 | Usuario real devuelto | Token validado en base | `corr-auth-verify-375886` | PASO |
| RefreshToken | ms-auth | gRPC | 200 | Nuevo access token real | Sesion real renovada | `corr-auth-verify-375886` | PASO |
| Logout | ms-auth | gRPC | 200 | `true` | Sesion invalidada | `corr-auth-verify-375886` | PASO |
| Roles y permisos | ms-auth/BFF guard | gRPC | 200 | Usuario `user`; mutation admin rechazada `FORBIDDEN` | Rol real validado | `corr-role-deny-375886` | PASO |
| Login admin seed | ms-auth | gRPC | 200 | `UNAUTHENTICATED` | Usuario seed no disponible en PostgreSQL Docker | `corr-admin-login-375886` | BLOQUEADO |
| Listar ciudades | ms-rutas | Kafka | 200 | Lista vacia | Respuesta real vacia de la base | `corr-read-public-375886` | PASO |
| Filtrar ciudades | ms-rutas | Kafka | 200 | Lista vacia | Respuesta real vacia de la base | `corr-filter-routes-375886` | PASO |
| Consultar ciudad inexistente | ms-rutas | Kafka | 200 | `NOT_FOUND` | Respuesta real del microservicio | `corr-mcp-auth-375886` | PASO |
| Crear ciudad | ms-rutas | Kafka | 200 | No probada | Contrato disponible; requiere usuario admin y no hay seed disponible | N/A | PENDIENTE |
| Actualizar/eliminar ciudad | ms-rutas | Kafka | 200 | No probadas | Contratos disponibles; requieren dato existente y usuario admin | N/A | PENDIENTE |
| Listar rutas | ms-rutas | Kafka | 200 | Lista vacia | Respuesta real vacia de la base | `corr-read-public-375886` | PASO |
| Consultar/crear/eliminar ruta | ms-rutas | Kafka | 200 | No probadas | Contratos disponibles; no hay datos base ni admin disponible | N/A | PENDIENTE |
| Listar viajes | ms-rutas/Buses | Kafka | 200 | Lista vacia | ms-rutas respondio real; base sin viajes | `corr-read-public-375886` | PASO |
| Consultar/crear/actualizar viaje | ms-rutas/Buses | Kafka | 200 | No probadas | Contratos disponibles; requieren ruta y bus existentes | N/A | PENDIENTE |
| Listar buses | ms-buses | Kafka | 200 | `TIMEOUT` | Log: reply topic no permitido | `corr-buses-375886` | FALLO |
| Consultar bus | ms-buses | Kafka | 200 | `TIMEOUT` | Log: reply topic no permitido | `corr-bus-375886` | FALLO |
| Crear bus/cambiar estado | ms-buses | Kafka | 200 | No probadas | Requiere primero corregir reply topics y crear conductor | N/A | PENDIENTE |
| Listar conductores | ms-buses | Kafka | 200 | `TIMEOUT` | Log: reply topic no permitido | `corr-drivers-375886` | FALLO |
| Crear conductor | ms-buses | Kafka | 200 | No probada | Requiere corregir reply topics y usuario admin | N/A | PENDIENTE |
| Health MCP | MCP | HTTP | 200 | No aplica | `{ "status": "ok" }` | N/A | PASO |
| Optimizar ruta | MCP | HTTP | 200 | Validacion llego al BFF; ciudad inexistente `NOT_FOUND` antes de MCP | Flujo real bloqueado por datos/credenciales | `corr-mcp-auth-375886` | BLOQUEADO |
| Optimizar directo | MCP | HTTP | 500 | No aplica | Rechazo interno por configuracion faltante | `corr-mcp-direct-375886` | BLOQUEADO |
| Correlation header | BFF | HTTP middleware | 200 | Header de respuesta preservado | Respuesta GraphQL incluye el mismo ID | Varias | PASO |
| Correlation error | BFF | GraphQL filter | 200 | Extension `correlationId` presente | Respuesta mapeada a `UNAUTHENTICATED`/`FORBIDDEN`/`NOT_FOUND` | Varias | PASO |

## Hallazgos

1. Autenticacion real mediante gRPC:
   - Registro, login, `me`, refresh y logout respondieron desde ms-auth.
   - El usuario normal valido recibe `FORBIDDEN` en una mutation `ADMIN`.
   - Los tokens no se incluyen en este informe.

2. Rutas reales mediante Kafka:
   - Las consultas de ciudades, rutas y viajes llegaron y devolvieron datos vacios reales.
   - La base Docker de rutas tenia cero ciudades y cero conductores/buses segun las consultas directas a PostgreSQL.
   - No se pudieron crear operaciones administrativas sin un usuario admin operativo.

3. Buses bloqueado por configuracion:
   - ms-buses registra el fallo `reply topic "buses.*.reply" is not allowed`.
   - El entorno Docker de ms-buses no incluye esos topics en `KAFKA_REPLY_TOPICS`.
   - El timeout GraphQL es consistente con el rechazo real de la respuesta Kafka.

4. MCP bloqueado por credenciales:
   - `MCP_API_TOKEN`, `ANTHROPIC_API_KEY` y `ANTHROPIC_MODEL` estan sin configurar.
   - No se inventaron ni escribieron credenciales.
   - `/health` responde correctamente.
   - `/optimize` directo devuelve HTTP 500 sin credenciales.

5. CorrelationId:
   - El middleware conserva el header enviado y devuelve `x-correlation-id`.
   - El BFF propaga el ID al metadata gRPC y a los headers Kafka/HTTP segun implementacion.
   - GraphQL devuelve el ID en errores.
   - No fue posible afirmar propagacion integral de extremo a extremo en ms-rutas/ms-buses por falta de logs o respuestas verificables en el flujo fallido.

## Resultados de pruebas tecnicas

- Pruebas unitarias BFF: 71 aprobadas.
- Build Nest: aprobado.
- Limpieza: se elimino el usuario de prueba `probe375886@example.test`. No se crearon ciudades, rutas, viajes, buses ni conductores durante esta comprobacion.

## Operaciones pendientes

- Crear, actualizar y eliminar ciudades/rutas.
- Crear, consultar, actualizar y eliminar viajes.
- Crear/listar conductores y buses.
- Cambiar estado de bus.
- Validar admin en Docker Compose.
- Ejecutar optimizacion real con credenciales locales.
- Confirmar correlationId en logs de ms-rutas, ms-buses y mcp-optimizer.

## Reproduccion

```powershell
docker compose -f C:\Users\sofia\Desktop\Proyecto Microservicios\pathfinder-infra\docker-compose.yml ps
Invoke-RestMethod -Uri "http://127.0.0.1:3100/graphql" -Method Post -ContentType "application/json" -Headers @{"x-correlation-id"="corr-repro"} -Body '{"query":"mutation { register(input:{email:\"repro@example.test\",nombre:\"Repro\",password:\"Test-2026!\"}) { accessToken user { id email } } }"}'
Invoke-RestMethod -Uri "http://127.0.0.1:3100/graphql" -Method Post -ContentType "application/json" -Headers @{"x-correlation-id"="corr-repro"} -Body '{"query":"query { cities { id nombre pais region } rutas { id } travels { id } }"}'
docker logs pathfinder-infra-ms-buses-1
docker exec pathfinder-infra-mcp-optimizer-1 wget -qO- http://127.0.0.1:3000/health
npm test
npm run build
```
