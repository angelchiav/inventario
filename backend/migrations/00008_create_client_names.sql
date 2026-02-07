-- +goose Up
CREATE TABLE client_names (
    name TEXT PRIMARY KEY
);

-- +goose Down
DROP TABLE IF EXISTS client_names;
