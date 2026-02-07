-- +goose Up
-- Sales with optional client; stock is decreased via stock_movements.
CREATE TABLE sales (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_name TEXT,
    total DECIMAL(15, 2) NOT NULL DEFAULT 0,
    user_id UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE sale_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sale_id UUID NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    quantity DECIMAL(15, 4) NOT NULL CHECK (quantity > 0),
    unit_price DECIMAL(15, 4) NOT NULL CHECK (unit_price >= 0)
);

CREATE INDEX idx_sales_created ON sales(created_at);
CREATE INDEX idx_sale_items_sale ON sale_items(sale_id);

-- +goose Down
DROP INDEX IF EXISTS idx_sale_items_sale;
DROP INDEX IF EXISTS idx_sales_created;
DROP TABLE IF EXISTS sale_items;
DROP TABLE IF EXISTS sales;
