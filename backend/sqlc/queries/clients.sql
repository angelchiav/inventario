-- name: ListClients :many
SELECT id, user_id, name, email, phone, address, rut, notes, created_at, updated_at
FROM clients
WHERE user_id = $1
  AND ($2::text IS NULL OR $2 = '' OR name ILIKE '%' || $2 || '%' OR email ILIKE '%' || $2 || '%' OR phone ILIKE '%' || $2 || '%')
  AND ($3::text IS NULL OR $3 = '' OR email ILIKE '%' || $3 || '%')
  AND ($4::text IS NULL OR $4 = '' OR phone ILIKE '%' || $4 || '%')
ORDER BY name;

-- name: GetClient :one
SELECT id, user_id, name, email, phone, address, rut, notes, created_at, updated_at
FROM clients
WHERE id = $1 AND user_id = $2;

-- name: GetClientByName :one
SELECT id, user_id, name, email, phone, address, rut, notes, created_at, updated_at
FROM clients
WHERE user_id = $1 AND name = $2;

-- name: CreateClient :one
INSERT INTO clients (user_id, name, email, phone, address, rut, notes)
VALUES ($1, $2, $3, $4, $5, $6, $7)
RETURNING id, user_id, name, email, phone, address, rut, notes, created_at, updated_at;

-- name: UpdateClient :one
UPDATE clients
SET name = COALESCE(sqlc.narg('name'), name),
    email = COALESCE(sqlc.narg('email'), email),
    phone = COALESCE(sqlc.narg('phone'), phone),
    address = COALESCE(sqlc.narg('address'), address),
    rut = COALESCE(sqlc.narg('rut'), rut),
    notes = COALESCE(sqlc.narg('notes'), notes),
    updated_at = now()
WHERE id = sqlc.arg('id') AND user_id = sqlc.arg('user_id')
RETURNING id, user_id, name, email, phone, address, rut, notes, created_at, updated_at;

-- Names for sale form: clients union distinct names from sales (scoped by user)
-- name: ListClientNames :many
SELECT name FROM (
    SELECT name FROM clients c WHERE c.user_id = $1
    UNION
    SELECT DISTINCT TRIM(s.client_name)::text AS name
    FROM sales s
    WHERE s.user_id = $1 AND s.client_name IS NOT NULL AND TRIM(s.client_name) != ''
) t
ORDER BY name;
