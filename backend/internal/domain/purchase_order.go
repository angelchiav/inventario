package domain

import (
	"time"

	"github.com/google/uuid"
)

// PurchaseOrderStatus lifecycle: draft -> confirmed -> received; or cancelled.
type PurchaseOrderStatus string

const (
	StatusDraft     PurchaseOrderStatus = "draft"
	StatusConfirmed PurchaseOrderStatus = "confirmed"
	StatusReceived  PurchaseOrderStatus = "received"
	StatusCancelled PurchaseOrderStatus = "cancelled"
)

// PurchaseOrderItem is a line item on a purchase order.
type PurchaseOrderItem struct {
	ID        uuid.UUID
	ProductID uuid.UUID
	Quantity  float64
	UnitPrice float64
}

// PurchaseOrder is the aggregate for a supplier order.
// Stock impact happens only on confirm; cancel reverses movements.
type PurchaseOrder struct {
	ID          uuid.UUID
	SupplierID  uuid.UUID
	Status      PurchaseOrderStatus
	Total       float64
	Items       []PurchaseOrderItem
	ConfirmedAt *time.Time
	CreatedAt   time.Time
	UpdatedAt   time.Time
}

// CanConfirm returns true if order is in draft.
func (po PurchaseOrder) CanConfirm() bool {
	return po.Status == StatusDraft
}

// CanReceive returns true if order is confirmed.
func (po PurchaseOrder) CanReceive() bool {
	return po.Status == StatusConfirmed
}

// CanCancel returns true if order is draft or confirmed (before received).
func (po PurchaseOrder) CanCancel() bool {
	return po.Status == StatusDraft || po.Status == StatusConfirmed
}
