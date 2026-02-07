package app

import (
	"context"

	"github.com/google/uuid"
	"github.com/inventario/backend/internal/domain"
	apperr "github.com/inventario/backend/internal/pkg/errors"
	"github.com/inventario/backend/internal/ports"
)

const refTypePurchaseOrder = "purchase_order"

// CreatePurchaseOrder creates a draft purchase order for a supplier (scoped by user).
func CreatePurchaseOrder(ctx context.Context, repo ports.PurchaseOrderRepository, userID uuid.UUID, supplierID uuid.UUID) (*domain.PurchaseOrder, error) {
	return repo.Create(ctx, userID, supplierID)
}

// GetPurchaseOrder returns a purchase order by ID with items (scoped by user).
func GetPurchaseOrder(ctx context.Context, repo ports.PurchaseOrderRepository, userID, id uuid.UUID) (*domain.PurchaseOrder, error) {
	po, err := repo.GetByID(ctx, userID, id)
	if err != nil {
		return nil, apperr.NewInternal("get purchase order", err)
	}
	if po == nil {
		return nil, apperr.NewNotFound("purchase order not found")
	}
	return po, nil
}

// ListPurchaseOrders returns purchase orders with optional status filter (scoped by user).
func ListPurchaseOrders(ctx context.Context, repo ports.PurchaseOrderRepository, userID uuid.UUID, status *string) ([]domain.PurchaseOrder, error) {
	return repo.List(ctx, userID, status)
}

// AddPurchaseOrderItem adds a line item to a draft order (scoped by user).
func AddPurchaseOrderItem(ctx context.Context, repo ports.PurchaseOrderRepository, userID uuid.UUID, orderID uuid.UUID, productID uuid.UUID, quantity, unitPrice float64) error {
	if quantity <= 0 || unitPrice < 0 {
		return apperr.NewValidation("quantity must be positive and unit_price non-negative", nil)
	}
	po, _ := repo.GetByID(ctx, userID, orderID)
	if po == nil {
		return apperr.NewNotFound("purchase order not found")
	}
	if po.Status != domain.StatusDraft {
		return apperr.NewValidation("can only add items to draft orders", nil)
	}
	return repo.AddItem(ctx, orderID, productID, quantity, unitPrice)
}

// ConfirmPurchaseOrder confirms the order and adds stock (runs in transaction, scoped by user).
func ConfirmPurchaseOrder(ctx context.Context, txRunner ports.TxRunner, poRepo ports.PurchaseOrderRepository, stockRepo ports.StockRepository, userID uuid.UUID, orderID uuid.UUID) error {
	uid := &userID
	return txRunner.RunInTx(ctx, func(txCtx context.Context) error {
		po, err := poRepo.GetByID(txCtx, userID, orderID)
		if err != nil || po == nil {
			return apperr.NewNotFound("purchase order not found")
		}
		if !po.CanConfirm() {
			return apperr.NewValidation("order cannot be confirmed", nil)
		}
		if err := poRepo.UpdateStatus(txCtx, userID, orderID, domain.StatusConfirmed); err != nil {
			return err
		}
		refType := refTypePurchaseOrder
		for _, item := range po.Items {
			m := domain.StockMovement{
				ProductID:      item.ProductID,
				Type:          domain.MovementPurchase,
				Quantity:       item.Quantity,
				ReferenceType:  &refType,
				ReferenceID:    &orderID,
				UserID:         uid,
			}
			if err := stockRepo.CreateMovement(txCtx, m); err != nil {
				return err
			}
		}
		var total float64
		for _, item := range po.Items {
			total += item.Quantity * item.UnitPrice
		}
		return poRepo.UpdateTotal(txCtx, userID, orderID, total)
	})
}

// ReceivePurchaseOrder sets status to received (scoped by user).
func ReceivePurchaseOrder(ctx context.Context, poRepo ports.PurchaseOrderRepository, userID uuid.UUID, orderID uuid.UUID) error {
	po, _ := poRepo.GetByID(ctx, userID, orderID)
	if po == nil {
		return apperr.NewNotFound("purchase order not found")
	}
	if !po.CanReceive() {
		return apperr.NewValidation("order must be confirmed to receive", nil)
	}
	return poRepo.UpdateStatus(ctx, userID, orderID, domain.StatusReceived)
}

// CancelPurchaseOrder cancels the order; if confirmed, reverses stock in transaction (scoped by user).
func CancelPurchaseOrder(ctx context.Context, txRunner ports.TxRunner, poRepo ports.PurchaseOrderRepository, stockRepo ports.StockRepository, userID uuid.UUID, orderID uuid.UUID) error {
	uid := &userID
	return txRunner.RunInTx(ctx, func(txCtx context.Context) error {
		po, err := poRepo.GetByID(txCtx, userID, orderID)
		if err != nil || po == nil {
			return apperr.NewNotFound("purchase order not found")
		}
		if !po.CanCancel() {
			return apperr.NewValidation("order cannot be cancelled", nil)
		}
		if po.Status == domain.StatusConfirmed {
			refType := refTypePurchaseOrder
			for _, item := range po.Items {
				m := domain.StockMovement{
					ProductID:     item.ProductID,
					Type:          domain.MovementReturn,
					Quantity:      -item.Quantity,
					ReferenceType: &refType,
					ReferenceID:   &orderID,
					UserID:        uid,
				}
				if err := stockRepo.CreateMovement(txCtx, m); err != nil {
					return err
				}
			}
		}
		return poRepo.UpdateStatus(txCtx, userID, orderID, domain.StatusCancelled)
	})
}
