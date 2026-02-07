-- +goose Up
-- Expenses for reporting: rent, salary, supplier, misc.
CREATE TABLE expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type TEXT NOT NULL CHECK (type IN ('rent', 'salary', 'supplier', 'misc')),
    amount DECIMAL(15, 2) NOT NULL CHECK (amount >= 0),
    description TEXT,
    period DATE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_expenses_period_type ON expenses(period, type);

-- +goose Down
DROP INDEX IF EXISTS idx_expenses_period_type;
DROP TABLE IF EXISTS expenses;
