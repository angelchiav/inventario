-- +goose Up
-- Scope all data by user: products, suppliers, purchase_orders, expenses, clients.
-- Backfill existing rows with first user so data is visible to that user until reassigned.

-- products
ALTER TABLE products ADD COLUMN user_id UUID REFERENCES users(id);
UPDATE products SET user_id = (SELECT id FROM users ORDER BY created_at LIMIT 1) WHERE user_id IS NULL;
ALTER TABLE products ALTER COLUMN user_id SET NOT NULL;
CREATE INDEX idx_products_user_id ON products(user_id);
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_sku_key;
CREATE UNIQUE INDEX products_user_sku_unique ON products(user_id, sku);

-- suppliers
ALTER TABLE suppliers ADD COLUMN user_id UUID REFERENCES users(id);
UPDATE suppliers SET user_id = (SELECT id FROM users ORDER BY created_at LIMIT 1) WHERE user_id IS NULL;
ALTER TABLE suppliers ALTER COLUMN user_id SET NOT NULL;
CREATE INDEX idx_suppliers_user_id ON suppliers(user_id);

-- purchase_orders
ALTER TABLE purchase_orders ADD COLUMN user_id UUID REFERENCES users(id);
UPDATE purchase_orders SET user_id = (SELECT id FROM users ORDER BY created_at LIMIT 1) WHERE user_id IS NULL;
ALTER TABLE purchase_orders ALTER COLUMN user_id SET NOT NULL;
CREATE INDEX idx_purchase_orders_user_id ON purchase_orders(user_id);

-- expenses
ALTER TABLE expenses ADD COLUMN user_id UUID REFERENCES users(id);
UPDATE expenses SET user_id = (SELECT id FROM users ORDER BY created_at LIMIT 1) WHERE user_id IS NULL;
ALTER TABLE expenses ALTER COLUMN user_id SET NOT NULL;
CREATE INDEX idx_expenses_user_id ON expenses(user_id);

-- clients
ALTER TABLE clients ADD COLUMN user_id UUID REFERENCES users(id);
UPDATE clients SET user_id = (SELECT id FROM users ORDER BY created_at LIMIT 1) WHERE user_id IS NULL;
ALTER TABLE clients ALTER COLUMN user_id SET NOT NULL;
CREATE INDEX idx_clients_user_id ON clients(user_id);
ALTER TABLE clients DROP CONSTRAINT IF EXISTS clients_name_key;
CREATE UNIQUE INDEX clients_user_name_unique ON clients(user_id, name);

-- +goose Down
DROP INDEX IF EXISTS clients_user_name_unique;
ALTER TABLE clients ADD CONSTRAINT clients_name_key UNIQUE (name);
DROP INDEX IF EXISTS idx_clients_user_id;
ALTER TABLE clients DROP COLUMN IF EXISTS user_id;

DROP INDEX IF EXISTS idx_expenses_user_id;
ALTER TABLE expenses DROP COLUMN IF EXISTS user_id;

DROP INDEX IF EXISTS idx_purchase_orders_user_id;
ALTER TABLE purchase_orders DROP COLUMN IF EXISTS user_id;

DROP INDEX IF EXISTS idx_suppliers_user_id;
ALTER TABLE suppliers DROP COLUMN IF EXISTS user_id;

ALTER TABLE products DROP CONSTRAINT IF EXISTS products_user_sku_unique;
ALTER TABLE products ADD CONSTRAINT products_sku_key UNIQUE (sku);
DROP INDEX IF EXISTS idx_products_user_id;
ALTER TABLE products DROP COLUMN IF EXISTS user_id;
