-- name: GetSale :one
SELECT id, client_name, total, user_id, created_at
FROM sales
WHERE id = $1 AND user_id = $2;

-- name: ListSales :many
SELECT id, client_name, total, user_id, created_at
FROM sales
WHERE user_id = $1
  AND ($2::timestamptz IS NULL OR created_at >= $2)
  AND ($3::timestamptz IS NULL OR created_at <= $3)
ORDER BY created_at DESC;

-- name: CreateSale :one
INSERT INTO sales (client_name, total, user_id)
VALUES ($1, $2, $3)
RETURNING id, client_name, total, user_id, created_at;

-- name: CreateSaleItem :one
INSERT INTO sale_items (sale_id, product_id, quantity, unit_price)
VALUES ($1, $2, $3, $4)
RETURNING id, sale_id, product_id, quantity, unit_price;

-- name: GetSaleItems :many
SELECT id, sale_id, product_id, quantity, unit_price
FROM sale_items
WHERE sale_id = $1;

-- name: ListSalesByClientName :many
SELECT id, client_name, total, user_id, created_at
FROM sales
WHERE user_id = $1 AND TRIM(client_name) = $2
ORDER BY created_at DESC;

-- name: GetSaleItemsWithProduct :many
SELECT si.id, si.sale_id, si.product_id, p.sku AS product_sku, p.name AS product_name, si.quantity, si.unit_price
FROM sale_items si
JOIN products p ON p.id = si.product_id
WHERE si.sale_id = $1;
