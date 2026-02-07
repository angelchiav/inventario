package app

import (
	"context"

	"github.com/google/uuid"
	"github.com/inventario/backend/internal/domain"
	apperr "github.com/inventario/backend/internal/pkg/errors"
	"github.com/inventario/backend/internal/ports"
	"github.com/inventario/backend/internal/pkg/validator"
)

// CreateSupplier creates a new supplier (scoped by user).
func CreateSupplier(ctx context.Context, repo ports.SupplierRepository, userID uuid.UUID, s domain.Supplier) (*domain.Supplier, error) {
	if !validator.StringNonEmpty(s.Name) {
		return nil, apperr.NewValidation("name is required", nil)
	}
	return repo.Create(ctx, userID, s)
}

// GetSupplier returns a supplier by ID (scoped by user).
func GetSupplier(ctx context.Context, repo ports.SupplierRepository, userID, id uuid.UUID) (*domain.Supplier, error) {
	s, err := repo.GetByID(ctx, userID, id)
	if err != nil {
		return nil, apperr.NewInternal("get supplier", err)
	}
	if s == nil {
		return nil, apperr.NewNotFound("supplier not found")
	}
	return s, nil
}

// ListSuppliers returns all suppliers (scoped by user).
func ListSuppliers(ctx context.Context, repo ports.SupplierRepository, userID uuid.UUID) ([]domain.Supplier, error) {
	return repo.List(ctx, userID)
}

// UpdateSupplier updates a supplier (scoped by user).
func UpdateSupplier(ctx context.Context, repo ports.SupplierRepository, userID uuid.UUID, s domain.Supplier) error {
	if !validator.StringNonEmpty(s.Name) {
		return apperr.NewValidation("name is required", nil)
	}
	existing, _ := repo.GetByID(ctx, userID, s.ID)
	if existing == nil {
		return apperr.NewNotFound("supplier not found")
	}
	return repo.Update(ctx, userID, s)
}

// DeleteSupplier deletes a supplier by ID (scoped by user).
func DeleteSupplier(ctx context.Context, repo ports.SupplierRepository, userID, id uuid.UUID) error {
	existing, _ := repo.GetByID(ctx, userID, id)
	if existing == nil {
		return apperr.NewNotFound("supplier not found")
	}
	return repo.Delete(ctx, userID, id)
}
