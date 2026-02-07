package domain

import (
	"time"

	"github.com/google/uuid"
)

// Client represents a customer with full contact and identification data.
type Client struct {
	ID        uuid.UUID
	Name      string
	Email     *string
	Phone     *string
	Address   *string
	Rut       *string
	Notes     *string
	CreatedAt time.Time
	UpdatedAt time.Time
}
