package domain

import (
	"time"

	"github.com/google/uuid"
)

// MovementType is the kind of stock change (purchase, sale, adjustment, return).
type MovementType string

const (
	MovementPurchase  MovementType = "purchase"
	MovementSale      MovementType = "sale"
	MovementAdjustment MovementType = "adjustment"
	MovementReturn    MovementType = "return"
)

// StockMovement records one auditable change in product quantity.
// Quantity is signed: positive for in, negative for out.
type StockMovement struct {
	ID            uuid.UUID
	ProductID     uuid.UUID
	Type          MovementType
	Quantity      float64
	ReferenceType *string
	ReferenceID   *uuid.UUID
	UserID        *uuid.UUID
	CreatedAt     time.Time
}
