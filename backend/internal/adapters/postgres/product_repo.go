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

// ProductRepository implements ports.ProductRepository using sqlc.
type ProductRepository struct {
	queries *sqlc.Queries
}

// NewProductRepository returns a ProductRepository that uses the given Queries.
func NewProductRepository(queries *sqlc.Queries) *ProductRepository {
	return &ProductRepository{queries: queries}
}

func (r *ProductRepository) queriesFor(ctx context.Context) *sqlc.Queries {
	if tx, ok := TxFromContext(ctx); ok {
		return sqlc.New(tx)
	}
	return r.queries
}

func productRowToDomain(row sqlc.Product) domain.Product {
	var desc string
	if row.Description.Valid {
		desc = row.Description.String
	}
	var unitPrice *float64
	if row.UnitPrice.Valid {
		f := numericToFloat(row.UnitPrice)
		unitPrice = &f
	}
	var maxStock *float64
	if row.MaxStock.Valid {
		f := numericToFloat(row.MaxStock)
		maxStock = &f
	}
	return domain.Product{
		ID:          pgtypeToUUID(row.ID),
		SKU:         row.Sku,
		Name:        row.Name,
		Description: desc,
		Unit:        row.Unit,
		UnitPrice:   unitPrice,
		MinStock:    numericToFloat(row.MinStock),
		MaxStock:    maxStock,
	}
}

func (r *ProductRepository) GetByID(ctx context.Context, userID, id uuid.UUID) (*domain.Product, error) {
	row, err := r.queriesFor(ctx).GetProduct(ctx, sqlc.GetProductParams{ID: uuidToPgtype(id), UserID: uuidToPgtype(userID)})
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, nil
		}
		return nil, err
	}
	p := productRowToDomain(row)
	return &p, nil
}

func (r *ProductRepository) GetBySKU(ctx context.Context, userID uuid.UUID, sku string) (*domain.Product, error) {
	row, err := r.queriesFor(ctx).GetProductBySKU(ctx, sqlc.GetProductBySKUParams{UserID: uuidToPgtype(userID), Sku: sku})
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, nil
		}
		return nil, err
	}
	p := productRowToDomain(row)
	return &p, nil
}

func (r *ProductRepository) List(ctx context.Context, userID uuid.UUID, nameFilter, skuFilter *string) ([]domain.Product, error) {
	var rows []sqlc.Product
	if nameFilter != nil || skuFilter != nil {
		arg := sqlc.ListProductsWithFilterParams{UserID: uuidToPgtype(userID)}
		if nameFilter != nil {
			arg.Column2 = *nameFilter
		}
		if skuFilter != nil {
			arg.Column3 = *skuFilter
		}
		var err error
		rows, err = r.queriesFor(ctx).ListProductsWithFilter(ctx, arg)
		if err != nil {
			return nil, err
		}
	} else {
		var err error
		rows, err = r.queriesFor(ctx).ListProducts(ctx, uuidToPgtype(userID))
		if err != nil {
			return nil, err
		}
	}
	out := make([]domain.Product, 0, len(rows))
	for _, row := range rows {
		out = append(out, productRowToDomain(row))
	}
	return out, nil
}

func (r *ProductRepository) Create(ctx context.Context, userID uuid.UUID, p domain.Product) (*domain.Product, error) {
	arg := sqlc.CreateProductParams{
		UserID:   uuidToPgtype(userID),
		Sku:      p.SKU,
		Name:     p.Name,
		Unit:     p.Unit,
		MinStock: floatToNumeric(p.MinStock),
	}
	if p.Description != "" {
		arg.Description = pgtype.Text{String: p.Description, Valid: true}
	}
	if p.UnitPrice != nil {
		arg.UnitPrice = floatToNumeric(*p.UnitPrice)
	} else {
		arg.UnitPrice = pgtype.Numeric{Valid: false}
	}
	if p.MaxStock != nil {
		arg.MaxStock = floatToNumeric(*p.MaxStock)
	} else {
		arg.MaxStock = pgtype.Numeric{Valid: false}
	}
	row, err := r.queriesFor(ctx).CreateProduct(ctx, arg)
	if err != nil {
		return nil, err
	}
	out := productRowToDomain(row)
	return &out, nil
}

func (r *ProductRepository) Update(ctx context.Context, userID uuid.UUID, p domain.Product) error {
	arg := sqlc.UpdateProductParams{
		ID:       uuidToPgtype(p.ID),
		UserID:   uuidToPgtype(userID),
		Sku:      pgtype.Text{String: p.SKU, Valid: true},
		Name:     pgtype.Text{String: p.Name, Valid: true},
		Unit:     pgtype.Text{String: p.Unit, Valid: true},
		MinStock: floatToNumeric(p.MinStock),
	}
	arg.Description = pgtype.Text{String: p.Description, Valid: p.Description != ""}
	if p.UnitPrice != nil {
		arg.UnitPrice = floatToNumeric(*p.UnitPrice)
	} else {
		arg.UnitPrice = pgtype.Numeric{Valid: false}
	}
	if p.MaxStock != nil {
		arg.MaxStock = floatToNumeric(*p.MaxStock)
	} else {
		arg.MaxStock = pgtype.Numeric{Valid: false}
	}
	_, err := r.queriesFor(ctx).UpdateProduct(ctx, arg)
	return err
}

func (r *ProductRepository) Delete(ctx context.Context, userID, id uuid.UUID) error {
	return r.queriesFor(ctx).DeleteProduct(ctx, sqlc.DeleteProductParams{ID: uuidToPgtype(id), UserID: uuidToPgtype(userID)})
}
