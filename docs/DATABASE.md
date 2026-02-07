# Base de datos

## Descripción de tablas

- **users**: Usuarios del sistema. `email` (único), `password_hash`, `role` (admin, operador, lectura). `created_at`, `updated_at` para trazabilidad.

- **products**: Catálogo de productos. `sku` (único), `name`, `description`, `unit`, `min_stock`, `max_stock`. Usado para alertas de stock bajo.

- **stock_movements**: Auditoría de todo cambio de stock. Cada fila es un movimiento: `product_id`, `type` (purchase, sale, adjustment, return), `quantity` (con signo: positivo entrada, negativo salida), `reference_type` y `reference_id` (p. ej. purchase_order o sale), `user_id` (opcional). El stock actual se obtiene sumando `quantity` por `product_id`. No se mantiene un campo “stock” en products para evitar inconsistencias y permitir historial completo.

- **suppliers**: Proveedores. `name`, `contact`, `email`, `phone`, `address`.

- **purchase_orders**: Órdenes de compra. `supplier_id`, `status` (draft, confirmed, received, cancelled), `total`, `confirmed_at` (cuando se confirma). El impacto en stock solo ocurre al confirmar; la cancelación revierte con movimientos de tipo return.

- **purchase_order_items**: Ítems de cada orden. `purchase_order_id`, `product_id`, `quantity`, `unit_price`.

- **sales**: Ventas. `client_name` (opcional), `total`, `user_id`, `created_at`.

- **sale_items**: Ítems de cada venta. `sale_id`, `product_id`, `quantity`, `unit_price`.

- **expenses**: Gastos para reportes. `type` (rent, salary, supplier, misc), `amount`, `description`, `period` (fecha del periodo). Índice por `period` y `type` para consultas de reportes.

## Relaciones

- `stock_movements.product_id` → `products.id`
- `stock_movements.user_id` → `users.id`
- `purchase_orders.supplier_id` → `suppliers.id`
- `purchase_order_items.purchase_order_id` → `purchase_orders.id`, `product_id` → `products.id`
- `sales.user_id` → `users.id`
- `sale_items.sale_id` → `sales.id`, `product_id` → `products.id`

## Índices

- `users(email)` – login y unicidad.
- `products(sku)` – unicidad y búsqueda.
- `stock_movements(product_id, created_at)` – stock por producto e historial.
- `stock_movements(reference_type, reference_id)` – trazabilidad por referencia.
- `purchase_orders(status, created_at)` – listados y reportes.
- `purchase_orders(supplier_id)` – órdenes por proveedor.
- `purchase_order_items(purchase_order_id)` – ítems por orden.
- `sales(created_at)` – reportes por fecha.
- `sale_items(sale_id)` – ítems por venta.
- `expenses(period, type)` – reportes de gastos por periodo y tipo.

## Justificación

- **Movimientos de stock**: Evita sobrescribir un “stock actual” y permite auditoría y conciliación. Las transacciones garantizan que confirmación de orden, venta y cancelación sean atómicas.
- **status en purchase_orders**: Flujo claro (draft → confirmed → received o cancelled) y consultas eficientes por estado.
- **expenses.period**: Permite reportes mensuales de gastos sin depender de fechas de creación.
