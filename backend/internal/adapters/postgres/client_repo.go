package postgres

import (
	"context"
	"errors"

	"github.com/google/uuid"
	"github.com/inventario/backend/internal/adapters/postgres/sqlc"
	"github.com/inventario/backend/internal/domain"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgtype"
)

// ClientRepository implements ports.ClientRepository using sqlc.
type ClientRepository struct {
	queries *sqlc.Queries
}

// NewClientRepository returns a ClientRepository that uses the given Queries.
func NewClientRepository(queries *sqlc.Queries) *ClientRepository {
	return &ClientRepository{queries: queries}
}

func clientRowToDomain(row sqlc.Client) domain.Client {
	var email, phone, address, rut, notes *string
	if row.Email.Valid {
		email = &row.Email.String
	}
	if row.Phone.Valid {
		phone = &row.Phone.String
	}
	if row.Address.Valid {
		address = &row.Address.String
	}
	if row.Rut.Valid {
		rut = &row.Rut.String
	}
	if row.Notes.Valid {
		notes = &row.Notes.String
	}
	c := domain.Client{
		ID:    pgtypeToUUID(row.ID),
		Name:  row.Name,
		Email: email,
		Phone: phone,
		Address: address,
		Rut:   rut,
		Notes: notes,
	}
	if row.CreatedAt.Valid {
		c.CreatedAt = row.CreatedAt.Time
	}
	if row.UpdatedAt.Valid {
		c.UpdatedAt = row.UpdatedAt.Time
	}
	return c
}

func (r *ClientRepository) List(ctx context.Context, userID uuid.UUID, filterQ, filterEmail, filterPhone string) ([]domain.Client, error) {
	arg := sqlc.ListClientsParams{
		UserID:  uuidToPgtype(userID),
		Column2: filterQ,
		Column3: filterEmail,
		Column4: filterPhone,
	}
	rows, err := r.queries.ListClients(ctx, arg)
	if err != nil {
		return nil, err
	}
	out := make([]domain.Client, 0, len(rows))
	for _, row := range rows {
		out = append(out, clientRowToDomain(row))
	}
	return out, nil
}

func (r *ClientRepository) GetByID(ctx context.Context, userID, id uuid.UUID) (*domain.Client, error) {
	row, err := r.queries.GetClient(ctx, sqlc.GetClientParams{ID: uuidToPgtype(id), UserID: uuidToPgtype(userID)})
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, nil
		}
		return nil, err
	}
	c := clientRowToDomain(row)
	return &c, nil
}

func (r *ClientRepository) Create(ctx context.Context, userID uuid.UUID, c domain.Client) (*domain.Client, error) {
	arg := sqlc.CreateClientParams{UserID: uuidToPgtype(userID), Name: c.Name}
	if c.Email != nil {
		arg.Email = pgtype.Text{String: *c.Email, Valid: true}
	}
	if c.Phone != nil {
		arg.Phone = pgtype.Text{String: *c.Phone, Valid: true}
	}
	if c.Address != nil {
		arg.Address = pgtype.Text{String: *c.Address, Valid: true}
	}
	if c.Rut != nil {
		arg.Rut = pgtype.Text{String: *c.Rut, Valid: true}
	}
	if c.Notes != nil {
		arg.Notes = pgtype.Text{String: *c.Notes, Valid: true}
	}
	row, err := r.queries.CreateClient(ctx, arg)
	if err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" {
			return nil, nil // caller will treat as conflict
		}
		return nil, err
	}
	out := clientRowToDomain(row)
	return &out, nil
}

func (r *ClientRepository) Update(ctx context.Context, userID uuid.UUID, c domain.Client) error {
	arg := sqlc.UpdateClientParams{
		ID:     uuidToPgtype(c.ID),
		UserID: uuidToPgtype(userID),
		Name:   pgtype.Text{String: c.Name, Valid: true},
	}
	if c.Email != nil {
		arg.Email = pgtype.Text{String: *c.Email, Valid: true}
	}
	if c.Phone != nil {
		arg.Phone = pgtype.Text{String: *c.Phone, Valid: true}
	}
	if c.Address != nil {
		arg.Address = pgtype.Text{String: *c.Address, Valid: true}
	}
	if c.Rut != nil {
		arg.Rut = pgtype.Text{String: *c.Rut, Valid: true}
	}
	if c.Notes != nil {
		arg.Notes = pgtype.Text{String: *c.Notes, Valid: true}
	}
	_, err := r.queries.UpdateClient(ctx, arg)
	return err
}

func (r *ClientRepository) ListClientNames(ctx context.Context, userID uuid.UUID) ([]string, error) {
	return r.queries.ListClientNames(ctx, uuidToPgtype(userID))
}
