-- +goose Up
ALTER TABLE products ADD COLUMN IF NOT EXISTS unit_price DECIMAL(15, 4);

-- +goose Down
ALTER TABLE products DROP COLUMN IF EXISTS unit_price;
