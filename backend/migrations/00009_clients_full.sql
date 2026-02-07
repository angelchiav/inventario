-- +goose Up
CREATE TABLE clients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    email TEXT,
    phone TEXT,
    address TEXT,
    rut TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO clients (name)
SELECT DISTINCT name FROM client_names
ON CONFLICT (name) DO NOTHING;

DROP TABLE client_names;

CREATE INDEX idx_clients_name ON clients(name);
CREATE INDEX idx_clients_email ON clients(email) WHERE email IS NOT NULL;
CREATE INDEX idx_clients_phone ON clients(phone) WHERE phone IS NOT NULL;

-- +goose Down
CREATE TABLE client_names (name TEXT PRIMARY KEY);
INSERT INTO client_names (name) SELECT name FROM clients;
DROP INDEX IF EXISTS idx_clients_phone;
DROP INDEX IF EXISTS idx_clients_email;
DROP INDEX IF EXISTS idx_clients_name;
DROP TABLE clients;
