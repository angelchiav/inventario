-- +goose Up
-- Products catalog with min/max stock for alerts.
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sku TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    description TEXT,
    unit TEXT NOT NULL DEFAULT 'unit',
    min_stock DECIMAL(15, 4) NOT NULL DEFAULT 0,
    max_stock DECIMAL(15, 4),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Full audit trail of every stock change (purchase, sale, adjustment, return).
CREATE TABLE stock_movements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    type TEXT NOT NULL CHECK (type IN ('purchase', 'sale', 'adjustment', 'return')),
    quantity DECIMAL(15, 4) NOT NULL,
    reference_type TEXT,
    reference_id UUID,
    user_id UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_stock_movements_product_created ON stock_movements(product_id, created_at);

-- +goose Down
DROP INDEX IF EXISTS idx_stock_movements_product_created;
DROP TABLE IF EXISTS stock_movements;
DROP TABLE IF EXISTS products;
