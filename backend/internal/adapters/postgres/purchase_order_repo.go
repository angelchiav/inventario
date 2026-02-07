package postgres

import (
	"context"
	"errors"
	"time"

	"github.com/google/uuid"
	"github.com/inventario/backend/internal/adapters/postgres/sqlc"
	"github.com/inventario/backend/internal/domain"
	"github.com/jackc/pgx/v5"
)

// PurchaseOrderRepository implements ports.PurchaseOrderRepository using sqlc.
type PurchaseOrderRepository struct {
	queries *sqlc.Queries
}

// NewPurchaseOrderRepository returns a PurchaseOrderRepository that uses the given Queries.
func NewPurchaseOrderRepository(queries *sqlc.Queries) *PurchaseOrderRepository {
	return &PurchaseOrderRepository{queries: queries}
}

func (r *PurchaseOrderRepository) queriesFor(ctx context.Context) *sqlc.Queries {
	if tx, ok := TxFromContext(ctx); ok {
		return sqlc.New(tx)
	}
	return r.queries
}

func poStatusToDomain(s string) domain.PurchaseOrderStatus {
	switch s {
	case "draft":
		return domain.StatusDraft
	case "confirmed":
		return domain.StatusConfirmed
	case "received":
		return domain.StatusReceived
	case "cancelled":
		return domain.StatusCancelled
	}
	return domain.StatusDraft
}

func poRowToDomain(row sqlc.PurchaseOrder, items []domain.PurchaseOrderItem) domain.PurchaseOrder {
	var confirmedAt *time.Time
	if row.ConfirmedAt.Valid {
		confirmedAt = &row.ConfirmedAt.Time
	}
	var createdAt, updatedAt time.Time
	if row.CreatedAt.Valid {
		createdAt = row.CreatedAt.Time
	}
	if row.UpdatedAt.Valid {
		updatedAt = row.UpdatedAt.Time
	}
	return domain.PurchaseOrder{
		ID:          pgtypeToUUID(row.ID),
		SupplierID:   pgtypeToUUID(row.SupplierID),
		Status:       poStatusToDomain(row.Status),
		Total:        numericToFloat(row.Total),
		Items:        items,
		ConfirmedAt:  confirmedAt,
		CreatedAt:    createdAt,
		UpdatedAt:    updatedAt,
	}
}

func (r *PurchaseOrderRepository) GetByID(ctx context.Context, userID, id uuid.UUID) (*domain.PurchaseOrder, error) {
	row, err := r.queriesFor(ctx).GetPurchaseOrder(ctx, sqlc.GetPurchaseOrderParams{ID: uuidToPgtype(id), UserID: uuidToPgtype(userID)})
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, nil
		}
		return nil, err
	}
	itemRows, _ := r.queriesFor(ctx).GetPurchaseOrderItems(ctx, sqlc.GetPurchaseOrderItemsParams{PurchaseOrderID: uuidToPgtype(id), UserID: uuidToPgtype(userID)})
	items := make([]domain.PurchaseOrderItem, 0, len(itemRows))
	for _, i := range itemRows {
		items = append(items, domain.PurchaseOrderItem{
			ID:        pgtypeToUUID(i.ID),
			ProductID: pgtypeToUUID(i.ProductID),
			Quantity:  numericToFloat(i.Quantity),
			UnitPrice: numericToFloat(i.UnitPrice),
		})
	}
	po := poRowToDomain(row, items)
	return &po, nil
}

func (r *PurchaseOrderRepository) List(ctx context.Context, userID uuid.UUID, status *string) ([]domain.PurchaseOrder, error) {
	var rows []sqlc.PurchaseOrder
	if status != nil && *status != "" {
		var err error
		rows, err = r.queriesFor(ctx).ListPurchaseOrdersByStatus(ctx, sqlc.ListPurchaseOrdersByStatusParams{UserID: uuidToPgtype(userID), Column2: *status})
		if err != nil {
			return nil, err
		}
	} else {
		var err error
		rows, err = r.queriesFor(ctx).ListPurchaseOrders(ctx, uuidToPgtype(userID))
		if err != nil {
			return nil, err
		}
	}
	out := make([]domain.PurchaseOrder, 0, len(rows))
	for _, row := range rows {
		itemRows, _ := r.queriesFor(ctx).GetPurchaseOrderItems(ctx, sqlc.GetPurchaseOrderItemsParams{PurchaseOrderID: row.ID, UserID: uuidToPgtype(userID)})
		items := make([]domain.PurchaseOrderItem, 0, len(itemRows))
		for _, i := range itemRows {
			items = append(items, domain.PurchaseOrderItem{
				ID:        pgtypeToUUID(i.ID),
				ProductID: pgtypeToUUID(i.ProductID),
				Quantity:  numericToFloat(i.Quantity),
				UnitPrice: numericToFloat(i.UnitPrice),
			})
		}
		out = append(out, poRowToDomain(row, items))
	}
	return out, nil
}

func (r *PurchaseOrderRepository) Create(ctx context.Context, userID uuid.UUID, supplierID uuid.UUID) (*domain.PurchaseOrder, error) {
	row, err := r.queriesFor(ctx).CreatePurchaseOrder(ctx, sqlc.CreatePurchaseOrderParams{UserID: uuidToPgtype(userID), SupplierID: uuidToPgtype(supplierID)})
	if err != nil {
		return nil, err
	}
	po := poRowToDomain(row, nil)
	return &po, nil
}

func (r *PurchaseOrderRepository) UpdateStatus(ctx context.Context, userID uuid.UUID, id uuid.UUID, status domain.PurchaseOrderStatus) error {
	_, err := r.queriesFor(ctx).UpdatePurchaseOrderStatus(ctx, sqlc.UpdatePurchaseOrderStatusParams{
		ID:     uuidToPgtype(id),
		Status: string(status),
		UserID: uuidToPgtype(userID),
	})
	return err
}

func (r *PurchaseOrderRepository) UpdateTotal(ctx context.Context, userID uuid.UUID, id uuid.UUID, total float64) error {
	return r.queriesFor(ctx).UpdatePurchaseOrderTotal(ctx, sqlc.UpdatePurchaseOrderTotalParams{
		ID:     uuidToPgtype(id),
		UserID: uuidToPgtype(userID),
		Total:  floatToNumeric(total),
	})
}

func (r *PurchaseOrderRepository) GetItems(ctx context.Context, userID uuid.UUID, orderID uuid.UUID) ([]domain.PurchaseOrderItem, error) {
	rows, err := r.queriesFor(ctx).GetPurchaseOrderItems(ctx, sqlc.GetPurchaseOrderItemsParams{PurchaseOrderID: uuidToPgtype(orderID), UserID: uuidToPgtype(userID)})
	if err != nil {
		return nil, err
	}
	out := make([]domain.PurchaseOrderItem, 0, len(rows))
	for _, i := range rows {
		out = append(out, domain.PurchaseOrderItem{
			ID:        pgtypeToUUID(i.ID),
			ProductID: pgtypeToUUID(i.ProductID),
			Quantity:  numericToFloat(i.Quantity),
			UnitPrice: numericToFloat(i.UnitPrice),
		})
	}
	return out, nil
}

func (r *PurchaseOrderRepository) AddItem(ctx context.Context, orderID uuid.UUID, productID uuid.UUID, quantity, unitPrice float64) error {
	_, err := r.queriesFor(ctx).CreatePurchaseOrderItem(ctx, sqlc.CreatePurchaseOrderItemParams{
		PurchaseOrderID: uuidToPgtype(orderID),
		ProductID:       uuidToPgtype(productID),
		Quantity:        floatToNumeric(quantity),
		UnitPrice:       floatToNumeric(unitPrice),
	})
	return err
}

func (r *PurchaseOrderRepository) DeleteItems(ctx context.Context, userID uuid.UUID, orderID uuid.UUID) error {
	return r.queriesFor(ctx).DeletePurchaseOrderItems(ctx, sqlc.DeletePurchaseOrderItemsParams{PurchaseOrderID: uuidToPgtype(orderID), UserID: uuidToPgtype(userID)})
}
