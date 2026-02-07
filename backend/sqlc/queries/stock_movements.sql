-- name: CreateStockMovement :one
INSERT INTO stock_movements (product_id, type, quantity, reference_type, reference_id, user_id)
VALUES ($1, $2, $3, $4, $5, $6)
RETURNING id, product_id, type, quantity, reference_type, reference_id, user_id, created_at;

-- name: ListMovementsByProduct :many
SELECT id, product_id, type, quantity, reference_type, reference_id, user_id, created_at
FROM stock_movements
WHERE product_id = $1
ORDER BY created_at DESC
LIMIT $2 OFFSET $3;

-- name: GetProductStock :one
SELECT COALESCE(SUM(quantity), 0)::decimal AS current_stock
FROM stock_movements
WHERE product_id = $1;
