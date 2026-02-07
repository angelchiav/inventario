package postgres

import (
	"context"
	"errors"

	"github.com/google/uuid"
	"github.com/inventario/backend/internal/adapters/postgres/sqlc"
	"github.com/inventario/backend/internal/domain"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
)

// SupplierRepository implements ports.SupplierRepository using sqlc.
type SupplierRepository struct {
	queries *sqlc.Queries
}

// NewSupplierRepository returns a SupplierRepository that uses the given Queries.
func NewSupplierRepository(queries *sqlc.Queries) *SupplierRepository {
	return &SupplierRepository{queries: queries}
}

func (r *SupplierRepository) queriesFor(ctx context.Context) *sqlc.Queries {
	if tx, ok := TxFromContext(ctx); ok {
		return sqlc.New(tx)
	}
	return r.queries
}

func supplierRowToDomain(row sqlc.Supplier) domain.Supplier {
	var contact, email, phone, address *string
	if row.Contact.Valid {
		contact = &row.Contact.String
	}
	if row.Email.Valid {
		email = &row.Email.String
	}
	if row.Phone.Valid {
		phone = &row.Phone.String
	}
	if row.Address.Valid {
		address = &row.Address.String
	}
	return domain.Supplier{
		ID:      pgtypeToUUID(row.ID),
		Name:    row.Name,
		Contact: contact,
		Email:   email,
		Phone:   phone,
		Address: address,
	}
}

func (r *SupplierRepository) GetByID(ctx context.Context, userID, id uuid.UUID) (*domain.Supplier, error) {
	row, err := r.queriesFor(ctx).GetSupplier(ctx, sqlc.GetSupplierParams{ID: uuidToPgtype(id), UserID: uuidToPgtype(userID)})
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, nil
		}
		return nil, err
	}
	s := supplierRowToDomain(row)
	return &s, nil
}

func (r *SupplierRepository) List(ctx context.Context, userID uuid.UUID) ([]domain.Supplier, error) {
	rows, err := r.queriesFor(ctx).ListSuppliers(ctx, uuidToPgtype(userID))
	if err != nil {
		return nil, err
	}
	out := make([]domain.Supplier, 0, len(rows))
	for _, row := range rows {
		out = append(out, supplierRowToDomain(row))
	}
	return out, nil
}

func (r *SupplierRepository) Create(ctx context.Context, userID uuid.UUID, s domain.Supplier) (*domain.Supplier, error) {
	arg := sqlc.CreateSupplierParams{UserID: uuidToPgtype(userID), Name: s.Name}
	if s.Contact != nil {
		arg.Contact = pgtype.Text{String: *s.Contact, Valid: true}
	}
	if s.Email != nil {
		arg.Email = pgtype.Text{String: *s.Email, Valid: true}
	}
	if s.Phone != nil {
		arg.Phone = pgtype.Text{String: *s.Phone, Valid: true}
	}
	if s.Address != nil {
		arg.Address = pgtype.Text{String: *s.Address, Valid: true}
	}
	row, err := r.queriesFor(ctx).CreateSupplier(ctx, arg)
	if err != nil {
		return nil, err
	}
	out := supplierRowToDomain(row)
	return &out, nil
}

func (r *SupplierRepository) Update(ctx context.Context, userID uuid.UUID, s domain.Supplier) error {
	arg := sqlc.UpdateSupplierParams{
		ID:     uuidToPgtype(s.ID),
		UserID: uuidToPgtype(userID),
		Name:   pgtype.Text{String: s.Name, Valid: true},
	}
	arg.Contact = pgtype.Text{Valid: s.Contact != nil}
	if s.Contact != nil {
		arg.Contact.String = *s.Contact
	}
	arg.Email = pgtype.Text{Valid: s.Email != nil}
	if s.Email != nil {
		arg.Email.String = *s.Email
	}
	arg.Phone = pgtype.Text{Valid: s.Phone != nil}
	if s.Phone != nil {
		arg.Phone.String = *s.Phone
	}
	arg.Address = pgtype.Text{Valid: s.Address != nil}
	if s.Address != nil {
		arg.Address.String = *s.Address
	}
	_, err := r.queriesFor(ctx).UpdateSupplier(ctx, arg)
	return err
}

func (r *SupplierRepository) Delete(ctx context.Context, userID, id uuid.UUID) error {
	return r.queriesFor(ctx).DeleteSupplier(ctx, sqlc.DeleteSupplierParams{ID: uuidToPgtype(id), UserID: uuidToPgtype(userID)})
}
