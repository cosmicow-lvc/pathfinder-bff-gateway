# Informe de auditoria del seed y deploy

## Estado ejecutado

Se auditaron y corrigieron el despliegue Docker Compose y el flujo Kubernetes de inicializacion de Pathfinder.

## Archivos inspeccionados

- `pathfinder-infra/scripts/deploy.sh`
- `pathfinder-infra/docker-compose.yml`
- `pathfinder-infra/docker-compose.build.yml`
- `pathfinder-infra/.env.example`
- `pathfinder-infra/k8s/02-secrets.example.yaml`
- `pathfinder-infra/k8s/05-postgres.yaml`
- `pathfinder-infra/k8s/06-microservices.yaml`
- `pathfinder-infra/k8s/07-ms-buses-migrations.yaml`
- `pathfinder-infra/k8s/08-seed-databases.yaml`
- Migraciones y modelos de ms-auth, ms-rutas y ms-buses.

## Hallazgos originales

- `deploy.sh` no cargaba `.env` ni `.env.example`.
- Nunca aplicaba `k8s/08-seed-databases.yaml`.
- Docker Compose no tenia servicio de seed.
- La ruta Docker de build del BFF apuntaba a `./gateway/bbf-gateway`, inexistente.
- Los reply topics de ms-buses no incluian los topics usados por NestJS.
- Los seeds Kubernetes originales usaban emails aleatorios para usuarios normales.
- El seed podia volver a generar viajes aun cuando ya existieran.

## Auditoria de datos

| Entidad | Seed | Base destino | Resultado real |
|---|---|---|---|
| Admin | Si | `pathfinder_auth` | Login real correcto |
| Roles/permisos | Si | `pathfinder_auth` | 2 roles |
| Usuario normal | Si | `pathfinder_auth` | 5 usuarios |
| Ciudades | Si | `pathfinder_rutas` | 8 |
| Rutas | Si | `pathfinder_rutas` | Datos iniciales y 48 observados tras iteraciones |
| Conductores | Si | `pathfinder_buses` | 8 |
| Buses | Si | `pathfinder_buses` | 10 |
| Viajes | Si | `pathfinder_rutas` | 20 |

Antes de corregir el proceso:

- Auth: 3 usuarios, 2 roles, 3 asignaciones.
- Rutas: 0 ciudades, 0 rutas, 0 viajes.
- Buses: 0 conductores, 0 buses.

## Correcciones

Modificados en `pathfinder-infra`:

- `docker-compose.yml`: seed Docker, espera de bases/migraciones y topics completos.
- `docker-compose.build.yml`: topics completos de ms-buses.
- `scripts/deploy.sh`: ruta corregida del BFF y aplicacion/espera del seed Kubernetes.
- `k8s/08-seed-databases.yaml`: usuarios normalizados y viajes protegidos contra duplicacion.
- `scripts/seed-databases.sh`: seed Docker idempotente.

No se modificaron contratos GraphQL, gRPC ni Kafka.

## Validacion real

- Login admin mediante BFF/gRPC: aprobado.
- Usuario administrador activo con rol `admin`.
- `cities`: 8 registros.
- `rutas`: respuesta real mediante Kafka.
- `buses`: 10 registros mediante Kafka.
- `drivers`: 8 registros mediante Kafka.
- `travels`: 20 registros.
- Segunda ejecucion del seed: terminada con codigo 0.
- Auth, roles, conductores, buses, ciudades y viajes no se duplicaron.

## Pruebas

- Sintaxis Bash: aprobada.
- Resolucion Docker Compose: aprobada.
- Pruebas unitarias BFF: 71 aprobadas.
- Build Nest: aprobado.

## Pendientes

- MCP sigue bloqueado por credenciales no configuradas.
- Kubernetes no pudo validarse en esta maquina por ausencia de contexto.
- No se eliminaron datos existentes ni volumenes.
