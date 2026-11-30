# Prompt 10 — Auditoría del deploy.sh y validación del seed de Pathfinder

Necesito investigar por qué las bases de datos de Docker Compose aparecen vacías si el proyecto cuenta con un script `deploy.sh` en `pathfinder-infra` que supuestamente inicializa el entorno y carga datos mediante seed.

## 1. Auditar deploy.sh

Inspecciona completamente:

- `pathfinder-infra/deploy.sh`
- `pathfinder-infra/docker-compose.yml`
- `pathfinder-infra/docker-compose.build.yml`
- Archivos `.env` y `.env.example`.
- Scripts de migración y seed de:
  - `pathfinder-ms-auth`
  - `pathfinder-ms-rutas`
  - `pathfinder-ms-buses`

Determina exactamente:

1. Qué comandos ejecuta `deploy.sh`.
2. Si ejecuta migraciones.
3. Si ejecuta seeds.
4. En qué orden inicia los servicios.
5. Si espera a que PostgreSQL esté saludable antes de ejecutar los seeds.
6. Qué base de datos utiliza cada seed.
7. Si utiliza las mismas variables de entorno que los contenedores Docker.
8. Si el seed es idempotente.
9. Si existen condiciones que provocan que el seed se omita.

No asumas que el seed funciona por el simple hecho de que exista un archivo con ese nombre.

## 2. Auditar los datos iniciales esperados

Identifica qué datos debería crear el proceso de inicialización.

Como mínimo, verifica si existen seeds para:

- Usuario administrador.
- Roles y permisos.
- Usuario normal, si corresponde.
- Ciudades.
- Rutas.
- Conductores.
- Buses.
- Relaciones necesarias para crear viajes.

Para cada entidad indica:

| Entidad | Existe seed | Base de datos destino | Resultado real |
|---|---|---|---|
| Admin | | | |
| Roles/permisos | | | |
| Ciudades | | | |
| Rutas | | | |
| Conductores | | | |
| Buses | | | |

No inventes datos ni afirmes que una entidad tiene seed si no existe en el código.

## 3. Verificar el estado real de PostgreSQL

Consulta las tres bases de datos utilizadas por Docker:

- auth
- rutas
- buses

Comprueba directamente las tablas y sus registros.

Contrasta los resultados con los datos que deberían haber sido creados por los seeds.

También verifica si existen datos en otra base de datos distinta por una configuración incorrecta de las URLs de conexión.

## 4. Corregir deploy.sh si corresponde

Si encuentras que el proceso no ejecuta correctamente los seeds, corrígelo.

Requisitos:

- Mantener el orden correcto de inicialización.
- Esperar a que las bases de datos estén saludables.
- Ejecutar migraciones antes de los seeds.
- Ejecutar cada seed contra su base de datos correspondiente.
- Evitar duplicados al ejecutar deploy.sh varias veces.
- No eliminar volúmenes ni datos existentes automáticamente.
- No utilizar credenciales inventadas.
- No modificar contratos GraphQL, gRPC o Kafka para resolver problemas de inicialización.

Si el seed de alguna entidad no existe, informa esa ausencia en lugar de inventar un seed sin conocer el modelo de datos.

## 5. Validar el usuario administrador

Comprueba:

- Si el seed crea un administrador.
- Qué rol y permisos recibe.
- Si el usuario queda registrado correctamente en PostgreSQL.
- Si el login funciona a través del BFF y del gRPC real de ms-auth.

No muestres contraseñas ni tokens en el informe.

Si las credenciales se encuentran definidas en variables de entorno, utiliza esas variables sin imprimir sus valores.

## 6. Validación funcional posterior

Una vez corregido el proceso, ejecuta `deploy.sh` desde cero lógico, sin eliminar volúmenes ni datos existentes.

Después comprueba mediante operaciones reales:

1. Login del administrador.
2. Consulta de ciudades.
3. Consulta de rutas.
4. Consulta de buses.
5. Consulta de conductores.
6. Consulta de viajes.

Utiliza el BFF GraphQL y los microservicios reales. No uses mocks.

Si alguna operación falla, identifica si el problema corresponde al seed, a la configuración de Docker, al contrato Kafka o al propio microservicio.

## 7. Informe final

Entrega:

- Archivos inspeccionados.
- Funcionamiento original de deploy.sh.
- Problemas encontrados.
- Archivos modificados.
- Seeds ejecutados.
- Cantidad de registros creados por base de datos.
- Resultado del login administrador.
- Resultado de cada consulta GraphQL.
- Pruebas ejecutadas y resultados reales.
- Problemas que continúan pendientes.

IMPORTANTE: No declares que el seed funciona solamente porque el script terminó con código 0. Comprueba los registros directamente en PostgreSQL y valida el acceso mediante el BFF.