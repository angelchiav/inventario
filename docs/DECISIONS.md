# Decisiones técnicas (ADRs)

## ADR 1: Router HTTP – chi

Se eligió chi por ser ligero, idiomático con la librería estándar `net/http`, y por facilitar middleware y rutas versionadas (`/api/v1`). Alternativas como Fiber introducen más abstracción; para un API REST empresarial y auditable, chi ofrece simplicidad y control.

## ADR 2: Arquitectura hexagonal

El dominio (entidades y reglas) no depende de frameworks ni de la base de datos. Los casos de uso dependen solo de puertos (interfaces). Esto permite tests unitarios sin DB, sustitución de adaptadores (p. ej. otro almacenamiento) y una base de código mantenible y auditable por terceros.

## ADR 3: JWT para autenticación

JWT permite stateless auth y es estándar en APIs REST. El token incluye user_id y role; el middleware valida y carga el usuario desde el repositorio para tener el rol actualizado. No se usa sesión en servidor.

## ADR 4: Stock por movimientos (event sourcing ligero)

No se mantiene un campo “stock” en la tabla de productos. El stock actual es la suma de `stock_movements.quantity` por producto. Cada cambio (compra, venta, ajuste, devolución) es un registro inmutable. Ventajas: auditoría completa, reversiones claras (movimientos negativos) y consistencia mediante transacciones.

## ADR 5: sqlc para queries

Las consultas SQL viven en archivos y sqlc genera código Go tipado. Se reducen errores en tiempo de ejecución y el SQL queda centralizado y revisable. La integración con transacciones se hace pasando el mismo `DBTX` (pool o tx) según el contexto.

## ADR 6: Next.js para el frontend

Next.js 14 con App Router ofrece enrutado, SSR opcional y buena experiencia para dashboards y reportes. TypeScript y el ecosistema React son adecuados para equipos y mantenimiento a largo plazo. La API se consume desde el cliente con fetch y React Query para estado del servidor.
