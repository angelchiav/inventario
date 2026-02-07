-- name: GetSupplier :one
SELECT id, user_id, name, contact, email, phone, address, created_at, updated_at
FROM suppliers
WHERE id = $1 AND user_id = $2;

-- name: ListSuppliers :many
SELECT id, user_id, name, contact, email, phone, address, created_at, updated_at
FROM suppliers
WHERE user_id = $1
ORDER BY name;

-- name: CreateSupplier :one
INSERT INTO suppliers (user_id, name, contact, email, phone, address)
VALUES ($1, $2, $3, $4, $5, $6)
RETURNING id, user_id, name, contact, email, phone, address, created_at, updated_at;

-- name: UpdateSupplier :one
UPDATE suppliers
SET name = COALESCE(sqlc.narg('name'), name),
    contact = sqlc.narg('contact'),
    email = sqlc.narg('email'),
    phone = sqlc.narg('phone'),
    address = sqlc.narg('address'),
    updated_at = now()
WHERE id = sqlc.arg('id') AND user_id = sqlc.arg('user_id')
RETURNING id, user_id, name, contact, email, phone, address, created_at, updated_at;

-- name: DeleteSupplier :exec
DELETE FROM suppliers WHERE id = $1 AND user_id = $2;
