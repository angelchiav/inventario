-- name: GetPurchaseOrder :one
SELECT id, user_id, supplier_id, status, total, created_at, updated_at, confirmed_at
FROM purchase_orders
WHERE id = $1 AND user_id = $2;

-- name: ListPurchaseOrders :many
SELECT id, user_id, supplier_id, status, total, created_at, updated_at, confirmed_at
FROM purchase_orders
WHERE user_id = $1
ORDER BY created_at DESC;

-- name: ListPurchaseOrdersByStatus :many
SELECT id, user_id, supplier_id, status, total, created_at, updated_at, confirmed_at
FROM purchase_orders
WHERE user_id = $1 AND ($2::text IS NULL OR status = $2)
ORDER BY created_at DESC;

-- name: CreatePurchaseOrder :one
INSERT INTO purchase_orders (user_id, supplier_id, status, total)
VALUES ($1, $2, 'draft', 0)
RETURNING id, user_id, supplier_id, status, total, created_at, updated_at, confirmed_at;

-- name: UpdatePurchaseOrderStatus :one
UPDATE purchase_orders
SET status = $2,
    updated_at = now(),
    confirmed_at = CASE WHEN $2 = 'confirmed' AND confirmed_at IS NULL THEN now() ELSE confirmed_at END
WHERE id = $1 AND user_id = $3
RETURNING id, user_id, supplier_id, status, total, created_at, updated_at, confirmed_at;

-- name: UpdatePurchaseOrderTotal :exec
UPDATE purchase_orders SET total = $3, updated_at = now() WHERE id = $1 AND user_id = $2;

-- name: GetPurchaseOrderItems :many
SELECT poi.id, poi.purchase_order_id, poi.product_id, poi.quantity, poi.unit_price
FROM purchase_order_items poi
JOIN purchase_orders po ON po.id = poi.purchase_order_id
WHERE poi.purchase_order_id = $1 AND po.user_id = $2;

-- name: CreatePurchaseOrderItem :one
INSERT INTO purchase_order_items (purchase_order_id, product_id, quantity, unit_price)
VALUES ($1, $2, $3, $4)
RETURNING id, purchase_order_id, product_id, quantity, unit_price;

-- name: DeletePurchaseOrderItems :exec
DELETE FROM purchase_order_items
WHERE purchase_order_id = $1
  AND EXISTS (SELECT 1 FROM purchase_orders WHERE id = $1 AND user_id = $2);
