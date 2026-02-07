-- name: GetProduct :one
SELECT id, user_id, sku, name, description, unit, unit_price, min_stock, max_stock, created_at, updated_at
FROM products
WHERE id = $1 AND user_id = $2;

-- name: GetProductBySKU :one
SELECT id, user_id, sku, name, description, unit, unit_price, min_stock, max_stock, created_at, updated_at
FROM products
WHERE user_id = $1 AND sku = $2;

-- name: ListProducts :many
SELECT id, user_id, sku, name, description, unit, unit_price, min_stock, max_stock, created_at, updated_at
FROM products
WHERE user_id = $1
ORDER BY name;

-- name: ListProductsWithFilter :many
SELECT id, user_id, sku, name, description, unit, unit_price, min_stock, max_stock, created_at, updated_at
FROM products
WHERE user_id = $1
  AND ($2::text IS NULL OR name ILIKE '%' || $2 || '%')
  AND ($3::text IS NULL OR sku = $3)
ORDER BY name;

-- name: CreateProduct :one
INSERT INTO products (user_id, sku, name, description, unit, unit_price, min_stock, max_stock)
VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
RETURNING id, user_id, sku, name, description, unit, unit_price, min_stock, max_stock, created_at, updated_at;

-- name: UpdateProduct :one
UPDATE products
SET sku = COALESCE(sqlc.narg('sku'), sku),
    name = COALESCE(sqlc.narg('name'), name),
    description = sqlc.narg('description'),
    unit = COALESCE(sqlc.narg('unit'), unit),
    unit_price = sqlc.narg('unit_price'),
    min_stock = COALESCE(sqlc.narg('min_stock'), min_stock),
    max_stock = sqlc.narg('max_stock'),
    updated_at = now()
WHERE id = sqlc.arg('id') AND user_id = sqlc.arg('user_id')
RETURNING id, user_id, sku, name, description, unit, unit_price, min_stock, max_stock, created_at, updated_at;

-- name: DeleteProduct :exec
DELETE FROM products WHERE id = $1 AND user_id = $2;
