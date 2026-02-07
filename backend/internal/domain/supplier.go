package domain

import "github.com/google/uuid"

// Supplier represents a vendor for purchase orders.
type Supplier struct {
	ID      uuid.UUID
	Name    string
	Contact *string
	Email   *string
	Phone   *string
	Address *string
}
