package domain

import (
	"time"

	"github.com/google/uuid"
)

// ClientSaleItemReport is a sale line item with product details for client history.
type ClientSaleItemReport struct {
	ProductID   uuid.UUID
	ProductSKU  string
	ProductName string
	Quantity    float64
	UnitPrice   float64
	Subtotal    float64
}

// ClientSaleReport is a sale with full item details for client history.
type ClientSaleReport struct {
	SaleID     uuid.UUID
	ClientName string
	Total      float64
	CreatedAt  time.Time
	Items      []ClientSaleItemReport
}
