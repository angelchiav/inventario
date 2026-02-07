CREATE TABLE expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    type TEXT NOT NULL CHECK (type IN ('rent', 'salary', 'supplier', 'misc')),
    amount DECIMAL(15, 2) NOT NULL CHECK (amount >= 0),
    description TEXT,
    period DATE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
