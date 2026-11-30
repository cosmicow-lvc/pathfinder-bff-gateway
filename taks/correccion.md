### PROMPT 1 — Generar, corregir y fijar el contrato GraphQL del BFF

Actúa como un arquitecto de software senior especializado en NestJS, GraphQL Code First y diseño de contratos API.
Antes de continuar, implementa las instrucciones de `taks/allprompts.md`
Necesito corregir y formalizar el contrato GraphQL de `pathfinder-bff-gateway`.

La auditoría detectó que el contrato GraphQL no está suficientemente fijado y que existen problemas estructurales probables en, revisa de nuevo este punto con el directorio `pathfinder-infra` donde se encuentra la infraestructura y contratos:

- `OptimizeRouteInput`.
- `OptimizeResult`.
- `BusStatus`.

### Objetivo

Conseguir que el esquema GraphQL generado por NestJS sea explícito, válido, consistente y documentado.

### Paso 1: inspección

Revisa:

- Configuración GraphQL de NestJS.
- Todos los `@ObjectType()`.
- Todos los `@InputType()`.
- Todos los `@Field()`.
- Todos los enums.
- Todos los resolvers.
- DTO y tipos utilizados por los resolvers.
- Configuración de generación del esquema SDL.

Identifica los tipos que presentan diferencias entre su definición TypeScript y el esquema GraphQL generado.

### Paso 2: corregir tipos problemáticos

Analiza específicamente:

**OptimizeRouteInput**

- Verifica que todos sus campos tengan los decoradores GraphQL correctos.
- Comprueba tipos escalares, nulabilidad y listas.
- Asegúrate de que coincida con los parámetros que realmente consume el optimizador.

**OptimizeResult**

- Verifica que todos los campos devueltos por el servicio MCP estén representados correctamente.
- Distingue campos obligatorios y opcionales.
- Comprueba los tipos de listas y objetos anidados.
- No inventes campos que el servicio no devuelve.

**BusStatus**

- Comprueba que sea un enum GraphQL correctamente declarado.
- Verifica que los valores coincidan con los estados utilizados por el dominio de buses.
- Evita duplicar definiciones incompatibles.

### Paso 3: generar SDL

Configura la generación automática del esquema GraphQL a partir del código de NestJS.

El esquema generado debe guardarse en una ubicación clara y versionada dentro del repositorio.

Debe ser posible regenerarlo mediante un comando documentado.

### Paso 4: validar contrato

Comprueba que:

- El SDL se genera correctamente.
- No existen tipos duplicados.
- No existen campos con tipos incorrectos.
- Los argumentos de las operaciones coinciden con sus resolvers.
- Las operaciones reflejan las capacidades reales del backend.
- La nulabilidad está correctamente definida.

### Restricciones

- Mantén la arquitectura Code First existente.
- No migres a Schema First.
- No agregues operaciones que no tengan implementación.
- No agregues `updateRuta`, `deleteBus`, asignación de roles ni listados de roles solo porque aparecen en mocks o tipos.
- No cambies el comportamiento de negocio sin justificarlo.
- Si necesitas modificar un tipo, actualiza todos sus usos.

### Entregables

1. Correcciones realizadas.
2. SDL generado.
3. Comando para regenerar el esquema.
4. Lista de incompatibilidades resueltas.
5. Pruebas de generación y validación ejecutadas.

Al finalizar, muestra el SDL definitivo y espera antes de continuar con otras áreas.