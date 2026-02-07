# Documentación de la API

Base URL: `/api/v1`. Todas las rutas protegidas requieren header `Authorization: Bearer <token>` (JWT).

## Autenticación

### POST /login (público)

- **Body**: `{ "email": "string", "password": "string" }`
- **200**: `{ "token": "string", "user": { "id": "uuid", "email": "string", "role": "admin|operador|lectura" } }`
- **401**: `{ "code": "unauthorized", "message": "invalid credentials" }`

### GET /me (protegido)

- **200**: `{ "id": "uuid", "email": "string", "role": "string" }`
- **401**: si no hay token o es inválido

## Productos

- **GET /products** – Lista productos. Query: `name`, `sku` (filtros opcionales).
- **POST /products** – Crear (requiere rol operador o admin). Body: `sku`, `name`, `description?`, `unit?`, `min_stock`, `max_stock?`.
- **GET /products/:id** – Detalle.
- **PUT /products/:id** – Actualizar (operador/admin).
- **DELETE /products/:id** – Eliminar (operador/admin).
- **GET /products/:id/stock** – Stock actual (suma de movimientos).
- **GET /products/:id/movements** – Historial de movimientos. Query: `limit`, `offset`.

## Stock (ajustes manuales)

- **POST /stock/movements** – Crear movimiento de tipo `adjustment` o `return` (operador/admin). Body: `product_id`, `quantity`, `type` ("adjustment" | "return").

## Proveedores

- **GET /suppliers** – Lista.
- **POST /suppliers** – Crear (operador/admin). Body: `name`, `contact?`, `email?`, `phone?`, `address?`.
- **GET /suppliers/:id** – Detalle.
- **PUT /suppliers/:id** – Actualizar (operador/admin).
- **DELETE /suppliers/:id** – Eliminar (operador/admin).

## Órdenes de compra

- **GET /purchase-orders** – Lista. Query: `status` (opcional).
- **POST /purchase-orders** – Crear (operador/admin). Body: `supplier_id`.
- **GET /purchase-orders/:id** – Detalle con ítems.
- **POST /purchase-orders/:id/items** – Añadir ítem (solo borrador). Body: `product_id`, `quantity`, `unit_price`.
- **POST /purchase-orders/:id/confirm** – Confirmar (impacto en stock) (operador/admin).
- **POST /purchase-orders/:id/receive** – Marcar recibida (operador/admin).
- **POST /purchase-orders/:id/cancel** – Cancelar (reversión de stock si estaba confirmada) (operador/admin).

## Ventas

- **GET /sales** – Lista. Query: `from`, `to` (fechas ISO).
- **POST /sales** – Registrar venta (operador/admin). Body: `client_name?`, `items`: `[{ "product_id", "quantity", "unit_price" }]`.
- **GET /sales/:id** – Detalle con ítems.

## Gastos

- **GET /expenses** – Lista. Query: `from`, `to` (fecha), `type` (opcional).
- **POST /expenses** – Crear (operador/admin). Body: `type` (rent|salary|supplier|misc), `amount`, `description?`, `period` (YYYY-MM-DD).
- **GET /expenses/:id** – Detalle.
- **PUT /expenses/:id** – Actualizar (operador/admin).
- **DELETE /expenses/:id** – Eliminar (operador/admin).

## Reportes

- **GET /reports/purchases?from=&to=** – Total compras (confirmadas/recibidas) en el periodo.
- **GET /reports/sales?from=&to=** – Total ventas en el periodo.
- **GET /reports/expenses?from=&to=&type=** – Total gastos; `type` opcional.
- **GET /reports/top-products?from=&to=&limit=** – Productos más vendidos por cantidad.
- **GET /reports/low-stock** – Productos con stock actual por debajo del mínimo.
- **GET /reports/evolution?from=&to=** – Evolución mensual (ventas y compras por mes).

## Usuarios (solo admin)

- **GET /users** – Lista usuarios (sin password).
- **POST /users** – Crear. Body: `email`, `password`, `role` (admin|operador|lectura).
- **GET /users/:id** – Detalle.
- **PUT /users/:id** – Actualizar. Body: `email?`, `password?`, `role?`.
- **DELETE /users/:id** – Eliminar.

## Códigos de error (body JSON)

- **code**: `validation` → 400  
- **code**: `not_found` → 404  
- **code**: `conflict` → 409  
- **code**: `unauthorized` → 401  
- **code**: `forbidden` → 403  
- **code**: `internal` → 500  

Siempre se devuelve `{ "code": "...", "message": "..." }` en caso de error.
