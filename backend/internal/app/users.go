package app

import (
	"context"

	"github.com/google/uuid"
	"github.com/inventario/backend/internal/domain"
	apperr "github.com/inventario/backend/internal/pkg/errors"
	"github.com/inventario/backend/internal/ports"
	"github.com/inventario/backend/internal/pkg/validator"
)

// CreateUser creates a new user with hashed password (admin only).
func CreateUser(ctx context.Context, repo ports.UserRepository, email, passwordHash string, role domain.Role) (*domain.User, error) {
	if !validator.StringNonEmpty(email) {
		return nil, apperr.NewValidation("email is required", nil)
	}
	if passwordHash == "" {
		return nil, apperr.NewValidation("password is required", nil)
	}
	existing, _ := repo.GetByEmail(ctx, email)
	if existing != nil {
		return nil, apperr.NewConflict("user with this email already exists")
	}
	return repo.Create(ctx, email, passwordHash, role)
}

// GetUser returns a user by ID (without password).
func GetUser(ctx context.Context, repo ports.UserRepository, id uuid.UUID) (*domain.User, error) {
	u, err := repo.GetByID(ctx, id)
	if err != nil {
		return nil, apperr.NewInternal("get user", err)
	}
	if u == nil {
		return nil, apperr.NewNotFound("user not found")
	}
	return u, nil
}

// ListUsers returns all users (without password hashes).
func ListUsers(ctx context.Context, repo ports.UserRepository) ([]domain.User, error) {
	return repo.List(ctx)
}

// UpdateUser updates a user (admin only); passwordHash optional.
func UpdateUser(ctx context.Context, repo ports.UserRepository, id uuid.UUID, email *string, passwordHash *string, role *domain.Role) error {
	existing, _ := repo.GetByID(ctx, id)
	if existing == nil {
		return apperr.NewNotFound("user not found")
	}
	if email != nil {
		other, _ := repo.GetByEmail(ctx, *email)
		if other != nil && other.ID != id {
			return apperr.NewConflict("user with this email already exists")
		}
	}
	return repo.Update(ctx, id, email, passwordHash, role)
}

// DeleteUser deletes a user by ID (admin only).
func DeleteUser(ctx context.Context, repo ports.UserRepository, id uuid.UUID) error {
	existing, _ := repo.GetByID(ctx, id)
	if existing == nil {
		return apperr.NewNotFound("user not found")
	}
	return repo.Delete(ctx, id)
}
