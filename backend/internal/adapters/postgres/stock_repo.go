package postgres

import (
	"context"
	"time"

	"github.com/google/uuid"
	"github.com/inventario/backend/internal/adapters/postgres/sqlc"
	"github.com/inventario/backend/internal/domain"
	"github.com/jackc/pgx/v5/pgtype"
)

// StockRepository implements ports.StockRepository using sqlc.
type StockRepository struct {
	queries *sqlc.Queries
}

// NewStockRepository returns a StockRepository that uses the given Queries.
func NewStockRepository(queries *sqlc.Queries) *StockRepository {
	return &StockRepository{queries: queries}
}

func (r *StockRepository) queriesFor(ctx context.Context) *sqlc.Queries {
	if tx, ok := TxFromContext(ctx); ok {
		return sqlc.New(tx)
	}
	return r.queries
}

func movementRowToDomain(row sqlc.StockMovement) domain.StockMovement {
	var refType *string
	if row.ReferenceType.Valid {
		refType = &row.ReferenceType.String
	}
	var refID *uuid.UUID
	if row.ReferenceID.Valid {
		u := pgtypeToUUID(row.ReferenceID)
		refID = &u
	}
	var userID *uuid.UUID
	if row.UserID.Valid {
		u := pgtypeToUUID(row.UserID)
		userID = &u
	}
	var createdAt time.Time
	if row.CreatedAt.Valid {
		createdAt = row.CreatedAt.Time
	}
	return domain.StockMovement{
		ID:            pgtypeToUUID(row.ID),
		ProductID:     pgtypeToUUID(row.ProductID),
		Type:          domain.MovementType(row.Type),
		Quantity:      numericToFloat(row.Quantity),
		ReferenceType: refType,
		ReferenceID:   refID,
		UserID:        userID,
		CreatedAt:     createdAt,
	}
}

func (r *StockRepository) CreateMovement(ctx context.Context, m domain.StockMovement) error {
	arg := sqlc.CreateStockMovementParams{
		ProductID: uuidToPgtype(m.ProductID),
		Type:      string(m.Type),
		Quantity:  floatToNumeric(m.Quantity),
	}
	if m.ReferenceType != nil {
		arg.ReferenceType = pgtype.Text{String: *m.ReferenceType, Valid: true}
	}
	if m.ReferenceID != nil {
		arg.ReferenceID = uuidToPgtype(*m.ReferenceID)
	}
	if m.UserID != nil {
		arg.UserID = uuidToPgtype(*m.UserID)
	}
	_, err := r.queriesFor(ctx).CreateStockMovement(ctx, arg)
	return err
}

func (r *StockRepository) GetCurrentStock(ctx context.Context, productID uuid.UUID) (float64, error) {
	n, err := r.queriesFor(ctx).GetProductStock(ctx, uuidToPgtype(productID))
	if err != nil {
		return 0, err
	}
	return numericToFloat(n), nil
}

func (r *StockRepository) ListMovementsByProduct(ctx context.Context, productID uuid.UUID, limit, offset int) ([]domain.StockMovement, error) {
	rows, err := r.queriesFor(ctx).ListMovementsByProduct(ctx, sqlc.ListMovementsByProductParams{
		ProductID: uuidToPgtype(productID),
		Limit:     int32(limit),
		Offset:    int32(offset),
	})
	if err != nil {
		return nil, err
	}
	out := make([]domain.StockMovement, 0, len(rows))
	for _, row := range rows {
		out = append(out, movementRowToDomain(row))
	}
	return out, nil
}
