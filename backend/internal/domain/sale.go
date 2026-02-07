package domain

import (
	"time"

	"github.com/google/uuid"
)

// SaleItem is a line item on a sale.
type SaleItem struct {
	ProductID uuid.UUID `json:"product_id"`
	Quantity  float64  `json:"quantity"`
	UnitPrice float64  `json:"unit_price"`
}

// Sale represents a sales transaction; stock is decreased via stock_movements.
type Sale struct {
	ID         uuid.UUID
	ClientName *string
	Total      float64
	UserID     *uuid.UUID
	Items      []SaleItem
	CreatedAt  time.Time
}
