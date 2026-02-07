# Arquitectura técnica

## Enfoque: hexagonal (ports & adapters)

El backend está organizado en capas con el dominio en el centro y dependencias apuntando hacia dentro:

- **domain**: Entidades puras (Product, User, PurchaseOrder, Sale, StockMovement, etc.) y reglas de negocio (p. ej. `CanConfirm()`, `CanCancel()`). Sin dependencias externas.
- **ports**: Interfaces de repositorios (UserRepository, ProductRepository, StockRepository, etc.) y TxRunner para transacciones. El dominio no conoce implementaciones.
- **app**: Casos de uso que orquestan repos y validaciones (CreateProduct, ConfirmPurchaseOrder, RegisterSale, etc.).
- **adapters/http**: Handlers chi, middleware (auth, roles), binding y respuestas JSON. Llama a los casos de uso.
- **adapters/postgres**: Implementación de los repositorios usando sqlc (queries tipadas) y pgx. Soporta transacciones vía contexto (TxFromContext).
- **adapters/auth**: JWT (emisión y validación) y hash de contraseñas (bcrypt).

Flujo de una petición: **HTTP → chi → middleware (logger, auth) → handler → caso de uso → repositorio (port) → implementación postgres (sqlc) → PostgreSQL**.

## Transacciones y stock

- **Confirmación de orden de compra**: En una única transacción se actualiza el estado de la orden a `confirmed`, se insertan movimientos de stock (tipo `purchase`, cantidad positiva) por cada ítem y se actualiza el total. Si algo falla, todo se revierte.
- **Cancelación de orden**: Si la orden estaba `confirmed`, en transacción se insertan movimientos de reversión (tipo `return`, cantidad negativa) y se actualiza el estado a `cancelled`.
- **Registro de venta**: En transacción se crea la venta, sus ítems y los movimientos de stock (tipo `sale`, cantidad negativa). El stock actual se deriva siempre de la suma de movimientos (no se actualiza un campo “stock” aislado), lo que permite auditoría completa.

TxRunner (puerto) está implementado en postgres: `RunInTx(ctx, fn)` hace `BeginTx`, inyecta el `tx` en el contexto y ejecuta `fn`; los repositorios que participan en la misma transacción usan `TxFromContext(ctx)` para obtener el `sql.Tx` y ejecutar las queries con él.

## Errores y logs

- **Errores**: Paquete `pkg/errors` con códigos (validation, not_found, conflict, unauthorized, forbidden, internal). Los handlers traducen estos códigos a HTTP (400, 404, 409, 401, 403, 500) y devuelven un JSON unificado `{ "code": "...", "message": "..." }`.
- **Logs**: zerolog en arranque y en middleware de request (request_id, método, ruta, status, duración).

## Decisiones técnicas

- **chi**: Router HTTP minimalista y estándar, fácil de auditar y de integrar con middleware.
- **sqlc**: Queries SQL en archivos y código Go tipado generado; evita errores en tiempo de ejecución y centraliza el SQL.
- **goose**: Migraciones versionadas y reversibles, independientes del lenguaje de la aplicación.
- **Next.js**: Frontend moderno, App Router, buena experiencia para dashboards y reportes; TypeScript y ecosistema empresarial.
