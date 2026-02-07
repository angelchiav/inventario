package app

import (
	"context"
	"strings"

	"github.com/google/uuid"
	"github.com/inventario/backend/internal/domain"
	apperr "github.com/inventario/backend/internal/pkg/errors"
	"github.com/inventario/backend/internal/ports"
)

// ListClients returns clients with optional filters (scoped by user).
func ListClients(ctx context.Context, repo ports.ClientRepository, userID uuid.UUID, filterQ, filterEmail, filterPhone string) ([]domain.Client, error) {
	return repo.List(ctx, userID, strings.TrimSpace(filterQ), strings.TrimSpace(filterEmail), strings.TrimSpace(filterPhone))
}

// GetClient returns a client by ID (scoped by user).
func GetClient(ctx context.Context, repo ports.ClientRepository, userID, id uuid.UUID) (*domain.Client, error) {
	c, err := repo.GetByID(ctx, userID, id)
	if err != nil {
		return nil, apperr.NewInternal("get client", err)
	}
	if c == nil {
		return nil, apperr.NewNotFound("cliente no encontrado")
	}
	return c, nil
}

// CreateClient creates a client (scoped by user). Name is required.
func CreateClient(ctx context.Context, repo ports.ClientRepository, userID uuid.UUID, c domain.Client) (*domain.Client, error) {
	c.Name = strings.TrimSpace(c.Name)
	if c.Name == "" {
		return nil, apperr.NewValidation("el nombre del cliente es requerido", nil)
	}
	created, err := repo.Create(ctx, userID, c)
	if err != nil {
		return nil, err
	}
	if created == nil {
		return nil, apperr.NewConflict("ya existe un cliente con ese nombre")
	}
	return created, nil
}

// UpdateClient updates a client (scoped by user).
func UpdateClient(ctx context.Context, repo ports.ClientRepository, userID uuid.UUID, c domain.Client) error {
	c.Name = strings.TrimSpace(c.Name)
	if c.Name == "" {
		return apperr.NewValidation("el nombre del cliente es requerido", nil)
	}
	return repo.Update(ctx, userID, c)
}

// ListClientNames returns client names for the sale form (scoped by user).
func ListClientNames(ctx context.Context, repo ports.ClientRepository, userID uuid.UUID) ([]string, error) {
	return repo.ListClientNames(ctx, userID)
}
