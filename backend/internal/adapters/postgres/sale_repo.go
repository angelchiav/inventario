package postgres

import (
	"context"
	"errors"
	"time"

	"github.com/google/uuid"
	"github.com/inventario/backend/internal/adapters/postgres/sqlc"
	"github.com/inventario/backend/internal/domain"
	"github.com/inventario/backend/internal/ports"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
)

// SaleRepository implements ports.SaleRepository using sqlc.
type SaleRepository struct {
	queries *sqlc.Queries
}

// NewSaleRepository returns a SaleRepository that uses the given Queries.
func NewSaleRepository(queries *sqlc.Queries) *SaleRepository {
	return &SaleRepository{queries: queries}
}

func (r *SaleRepository) queriesFor(ctx context.Context) *sqlc.Queries {
	if tx, ok := TxFromContext(ctx); ok {
		return sqlc.New(tx)
	}
	return r.queries
}

func saleRowToDomain(row sqlc.Sale, items []domain.SaleItem) domain.Sale {
	var clientName *string
	if row.ClientName.Valid {
		clientName = &row.ClientName.String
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
	return domain.Sale{
		ID:         pgtypeToUUID(row.ID),
		ClientName: clientName,
		Total:      numericToFloat(row.Total),
		UserID:     userID,
		Items:      items,
		CreatedAt:  createdAt,
	}
}

func (r *SaleRepository) GetByID(ctx context.Context, userID, id uuid.UUID) (*domain.Sale, error) {
	row, err := r.queriesFor(ctx).GetSale(ctx, sqlc.GetSaleParams{ID: uuidToPgtype(id), UserID: uuidToPgtype(userID)})
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, nil
		}
		return nil, err
	}
	itemRows, _ := r.queriesFor(ctx).GetSaleItems(ctx, uuidToPgtype(id))
	items := make([]domain.SaleItem, 0, len(itemRows))
	for _, i := range itemRows {
		items = append(items, domain.SaleItem{
			ProductID: pgtypeToUUID(i.ProductID),
			Quantity:  numericToFloat(i.Quantity),
			UnitPrice: numericToFloat(i.UnitPrice),
		})
	}
	s := saleRowToDomain(row, items)
	return &s, nil
}

func (r *SaleRepository) List(ctx context.Context, userID uuid.UUID, from, to *time.Time) ([]domain.Sale, error) {
	arg := sqlc.ListSalesParams{UserID: uuidToPgtype(userID)}
	if from != nil {
		arg.Column2 = pgtype.Timestamptz{Time: *from, Valid: true}
	}
	if to != nil {
		arg.Column3 = pgtype.Timestamptz{Time: *to, Valid: true}
	}
	rows, err := r.queriesFor(ctx).ListSales(ctx, arg)
	if err != nil {
		return nil, err
	}
	out := make([]domain.Sale, 0, len(rows))
	for _, row := range rows {
		itemRows, _ := r.queriesFor(ctx).GetSaleItems(ctx, row.ID)
		items := make([]domain.SaleItem, 0, len(itemRows))
		for _, i := range itemRows {
			items = append(items, domain.SaleItem{
				ProductID: pgtypeToUUID(i.ProductID),
				Quantity:  numericToFloat(i.Quantity),
				UnitPrice: numericToFloat(i.UnitPrice),
			})
		}
		out = append(out, saleRowToDomain(row, items))
	}
	return out, nil
}

func (r *SaleRepository) Create(ctx context.Context, userID uuid.UUID, clientName *string, total float64) (*domain.Sale, error) {
	arg := sqlc.CreateSaleParams{
		UserID: uuidToPgtype(userID),
		Total:  floatToNumeric(total),
	}
	if clientName != nil {
		arg.ClientName = pgtype.Text{String: *clientName, Valid: true}
	}
	row, err := r.queriesFor(ctx).CreateSale(ctx, arg)
	if err != nil {
		return nil, err
	}
	s := saleRowToDomain(row, nil)
	return &s, nil
}

func (r *SaleRepository) AddItem(ctx context.Context, saleID uuid.UUID, productID uuid.UUID, quantity, unitPrice float64) error {
	_, err := r.queriesFor(ctx).CreateSaleItem(ctx, sqlc.CreateSaleItemParams{
		SaleID:    uuidToPgtype(saleID),
		ProductID: uuidToPgtype(productID),
		Quantity:  floatToNumeric(quantity),
		UnitPrice: floatToNumeric(unitPrice),
	})
	return err
}

func (r *SaleRepository) ListSalesByClientName(ctx context.Context, userID uuid.UUID, clientName string) ([]domain.Sale, error) {
	rows, err := r.queriesFor(ctx).ListSalesByClientName(ctx, sqlc.ListSalesByClientNameParams{UserID: uuidToPgtype(userID), ClientName: pgtype.Text{String: clientName, Valid: true}})
	if err != nil {
		return nil, err
	}
	out := make([]domain.Sale, 0, len(rows))
	for _, row := range rows {
		itemRows, _ := r.queriesFor(ctx).GetSaleItems(ctx, row.ID)
		items := make([]domain.SaleItem, 0, len(itemRows))
		for _, i := range itemRows {
			items = append(items, domain.SaleItem{
				ProductID: pgtypeToUUID(i.ProductID),
				Quantity:  numericToFloat(i.Quantity),
				UnitPrice: numericToFloat(i.UnitPrice),
			})
		}
		out = append(out, saleRowToDomain(row, items))
	}
	return out, nil
}

func (r *SaleRepository) GetSaleItemsWithProduct(ctx context.Context, saleID uuid.UUID) ([]ports.SaleItemWithProduct, error) {
	rows, err := r.queriesFor(ctx).GetSaleItemsWithProduct(ctx, uuidToPgtype(saleID))
	if err != nil {
		return nil, err
	}
	out := make([]ports.SaleItemWithProduct, 0, len(rows))
	for _, row := range rows {
		out = append(out, ports.SaleItemWithProduct{
			ProductID:   pgtypeToUUID(row.ProductID),
			ProductSKU:  row.ProductSku,
			ProductName: row.ProductName,
			Quantity:    numericToFloat(row.Quantity),
			UnitPrice:   numericToFloat(row.UnitPrice),
		})
	}
	return out, nil
}
