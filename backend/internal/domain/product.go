package domain

import "github.com/google/uuid"

// Product represents an inventory item with min/max stock for alerts.
type Product struct {
	ID          uuid.UUID
	SKU         string
	Name        string
	Description string
	Unit        string
	UnitPrice   *float64 // Precio unitario neto (sin IVA)
	MinStock    float64
	MaxStock    *float64
}
