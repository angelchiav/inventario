-- name: GetExpense :one
SELECT id, user_id, type, amount, description, period, created_at
FROM expenses
WHERE id = $1 AND user_id = $2;

-- name: ListExpenses :many
SELECT id, user_id, type, amount, description, period, created_at
FROM expenses
WHERE user_id = $1
  AND ($2::date IS NULL OR period >= $2)
  AND ($3::date IS NULL OR period <= $3)
  AND ($4::text IS NULL OR $4::text = '' OR type = $4)
ORDER BY period DESC, created_at DESC;

-- name: CreateExpense :one
INSERT INTO expenses (user_id, type, amount, description, period)
VALUES ($1, $2, $3, $4, $5)
RETURNING id, user_id, type, amount, description, period, created_at;

-- name: UpdateExpense :one
UPDATE expenses
SET type = COALESCE(sqlc.narg('type'), type),
    amount = COALESCE(sqlc.narg('amount'), amount),
    description = sqlc.narg('description'),
    period = COALESCE(sqlc.narg('period'), period)
WHERE id = sqlc.arg('id') AND user_id = sqlc.arg('user_id')
RETURNING id, user_id, type, amount, description, period, created_at;

-- name: DeleteExpense :exec
DELETE FROM expenses WHERE id = $1 AND user_id = $2;
