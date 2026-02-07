package app

import (
	"context"
	"time"

	"github.com/google/uuid"
	"github.com/inventario/backend/internal/domain"
	apperr "github.com/inventario/backend/internal/pkg/errors"
	"github.com/inventario/backend/internal/ports"
)

const refTypeSale = "sale"

// RegisterSale creates a sale with items and decreases stock (runs in transaction).
// Business rule: each item creates a stock movement (type sale, negative quantity) for full audit trail.
// Validates that there is sufficient stock for each product before creating the sale.
func RegisterSale(ctx context.Context, txRunner ports.TxRunner, saleRepo ports.SaleRepository, stockRepo ports.StockRepository, userID uuid.UUID, clientName *string, items []domain.SaleItem) (*domain.Sale, error) {
	if len(items) == 0 {
		return nil, apperr.NewValidation("at least one item required", nil)
	}
	var total float64
	for _, it := range items {
		if it.Quantity <= 0 || it.UnitPrice < 0 {
			return nil, apperr.NewValidation("quantity must be positive and unit_price non-negative", nil)
		}
		total += it.Quantity * it.UnitPrice
	}
	var created *domain.Sale
	uid := &userID
	err := txRunner.RunInTx(ctx, func(txCtx context.Context) error {
		productQty := make(map[uuid.UUID]float64)
		for _, it := range items {
			productQty[it.ProductID] += it.Quantity
		}
		for productID, need := range productQty {
			current, err := stockRepo.GetCurrentStock(txCtx, productID)
			if err != nil {
				return err
			}
			if current < need {
				return apperr.NewValidation("stock insuficiente para uno o más productos", nil)
			}
		}
		s, err := saleRepo.Create(txCtx, userID, clientName, total)
		if err != nil {
			return err
		}
		created = s
		refType := refTypeSale
		for _, it := range items {
			if err := saleRepo.AddItem(txCtx, s.ID, it.ProductID, it.Quantity, it.UnitPrice); err != nil {
				return err
			}
			m := domain.StockMovement{
				ProductID:     it.ProductID,
				Type:          domain.MovementSale,
				Quantity:      -it.Quantity,
				ReferenceType: &refType,
				ReferenceID:   &s.ID,
				UserID:        uid,
			}
			if err := stockRepo.CreateMovement(txCtx, m); err != nil {
				return err
			}
		}
		return nil
	})
	if err != nil {
		return nil, err
	}
	created.Items = items
	return created, nil
}

// GetSale returns a sale by ID (scoped by user).
func GetSale(ctx context.Context, repo ports.SaleRepository, userID, id uuid.UUID) (*domain.Sale, error) {
	s, err := repo.GetByID(ctx, userID, id)
	if err != nil {
		return nil, apperr.NewInternal("get sale", err)
	}
	if s == nil {
		return nil, apperr.NewNotFound("sale not found")
	}
	return s, nil
}

// ListSales returns sales with optional date range (scoped by user).
func ListSales(ctx context.Context, repo ports.SaleRepository, userID uuid.UUID, from, to *time.Time) ([]domain.Sale, error) {
	return repo.List(ctx, userID, from, to)
}

// GetClientSales returns all sales for a client with full item details (scoped by user).
func GetClientSales(ctx context.Context, repo ports.SaleRepository, userID uuid.UUID, clientName string) ([]domain.ClientSaleReport, error) {
	sales, err := repo.ListSalesByClientName(ctx, userID, clientName)
	if err != nil {
		return nil, err
	}
	out := make([]domain.ClientSaleReport, 0, len(sales))
	for _, s := range sales {
		itemsWithProduct, err := repo.GetSaleItemsWithProduct(ctx, s.ID) // sale already scoped by user
		if err != nil {
			return nil, err
		}
		items := make([]domain.ClientSaleItemReport, 0, len(itemsWithProduct))
		for _, it := range itemsWithProduct {
			subtotal := it.Quantity * it.UnitPrice
			items = append(items, domain.ClientSaleItemReport{
				ProductID:   it.ProductID,
				ProductSKU:  it.ProductSKU,
				ProductName: it.ProductName,
				Quantity:    it.Quantity,
				UnitPrice:   it.UnitPrice,
				Subtotal:    subtotal,
			})
		}
		clientNameStr := ""
		if s.ClientName != nil {
			clientNameStr = *s.ClientName
		}
		out = append(out, domain.ClientSaleReport{
			SaleID:     s.ID,
			ClientName: clientNameStr,
			Total:      s.Total,
			CreatedAt:  s.CreatedAt,
			Items:      items,
		})
	}
	return out, nil
}
