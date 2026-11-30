### PROMPT 2 — Implementar me y logout en el BFF mediante gRPC

Actúa como un desarrollador senior especializado en NestJS, GraphQL, autenticación JWT y gRPC.
Antes de continuar, implementa las instrucciones de `taks/allprompts.md`
Necesito completar el módulo de autenticación de `pathfinder-bff-gateway`.

La auditoría confirmó que faltan las operaciones:

- `me`.
- `logout`.

### Paso 1: analizar arquitectura existente

Inspecciona:

- AuthResolver.
- AuthGuard.
- Decoradores Public y Roles.
- AuthGrpcClient.
- Archivos `.proto` de autenticación.
- Servicios y métodos gRPC disponibles.
- Tipos de usuario y tokens.
- Manejo actual de errores gRPC.

Antes de implementar `logout`, verifica si el servicio gRPC de autenticación ofrece realmente un método equivalente.

No inventes un método gRPC ni supongas que existe.

### Paso 2: implementar me

Implementa la operación GraphQL `me` para recuperar al usuario autenticado.

Requisitos:

- Debe requerir autenticación.
- Debe obtener la identidad desde el contexto de la petición validado por AuthGuard.
- No debe confiar en un ID de usuario enviado por el frontend.
- Debe devolver exclusivamente los campos que forman parte del contrato público.
- Debe manejar correctamente la ausencia de usuario autenticado.
- Debe respetar los tipos GraphQL definidos.

Si el contexto no contiene toda la información necesaria, determina si existe una consulta gRPC adecuada para completar los datos.

### Paso 3: implementar logout

Implementa la operación GraphQL `logout` utilizando el servicio de autenticación gRPC.

Requisitos:

- Utiliza el método gRPC existente, si está disponible.
- Propaga la identidad o los datos de sesión necesarios según el contrato real.
- Maneja errores del servicio externo.
- No simules la invalidación del token si el servicio no la realiza.
- No afirmes que un token fue revocado cuando no existe esa garantía.
- Define una respuesta GraphQL coherente con el comportamiento real.

Si el servicio gRPC no ofrece logout, documenta qué modificación necesita el servicio de autenticación y no implementes una operación ficticia.

### Paso 4: pruebas

Agrega pruebas para:

- `me` con usuario autenticado.
- `me` sin autenticación.
- `me` con contexto inválido.
- `logout` exitoso.
- `logout` con error gRPC.
- `logout` cuando el servicio no está disponible.

### Restricciones

- No dupliques la lógica de autenticación del microservicio.
- No almacenes contraseñas ni tokens innecesariamente.
- No cambies el formato de los tokens sin justificación.
- Mantén la autorización en el backend.

### Entregables

Indica:

1. Archivos modificados.
2. Operaciones GraphQL definitivas.
3. Métodos gRPC utilizados.
4. Dependencias pendientes.
5. Pruebas ejecutadas y resultados.