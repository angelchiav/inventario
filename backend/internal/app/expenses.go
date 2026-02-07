package app

import (
	"context"
	"time"

	"github.com/google/uuid"
	"github.com/inventario/backend/internal/domain"
	apperr "github.com/inventario/backend/internal/pkg/errors"
	"github.com/inventario/backend/internal/ports"
)

// CreateExpense creates a new expense entry (scoped by user).
func CreateExpense(ctx context.Context, repo ports.ExpenseRepository, userID uuid.UUID, e domain.Expense) (*domain.Expense, error) {
	if e.Amount < 0 {
		return nil, apperr.NewValidation("amount must be non-negative", nil)
	}
	return repo.Create(ctx, userID, e)
}

// GetExpense returns an expense by ID (scoped by user).
func GetExpense(ctx context.Context, repo ports.ExpenseRepository, userID, id uuid.UUID) (*domain.Expense, error) {
	e, err := repo.GetByID(ctx, userID, id)
	if err != nil {
		return nil, apperr.NewInternal("get expense", err)
	}
	if e == nil {
		return nil, apperr.NewNotFound("expense not found")
	}
	return e, nil
}

// ListExpenses returns expenses with optional date range and type filter (scoped by user).
func ListExpenses(ctx context.Context, repo ports.ExpenseRepository, userID uuid.UUID, from, to *time.Time, typeFilter *domain.ExpenseType) ([]domain.Expense, error) {
	return repo.List(ctx, userID, from, to, typeFilter)
}

// UpdateExpense updates an expense (scoped by user).
func UpdateExpense(ctx context.Context, repo ports.ExpenseRepository, userID uuid.UUID, e domain.Expense) error {
	if e.Amount < 0 {
		return apperr.NewValidation("amount must be non-negative", nil)
	}
	existing, _ := repo.GetByID(ctx, userID, e.ID)
	if existing == nil {
		return apperr.NewNotFound("expense not found")
	}
	return repo.Update(ctx, userID, e)
}

// DeleteExpense deletes an expense by ID (scoped by user).
func DeleteExpense(ctx context.Context, repo ports.ExpenseRepository, userID, id uuid.UUID) error {
	existing, _ := repo.GetByID(ctx, userID, id)
	if existing == nil {
		return apperr.NewNotFound("expense not found")
	}
	return repo.Delete(ctx, userID, id)
}
