package postgres

import (
	"context"
	"errors"
	"time"

	"github.com/google/uuid"
	"github.com/inventario/backend/internal/adapters/postgres/sqlc"
	"github.com/inventario/backend/internal/domain"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
)

// ExpenseRepository implements ports.ExpenseRepository using sqlc.
type ExpenseRepository struct {
	queries *sqlc.Queries
}

// NewExpenseRepository returns an ExpenseRepository that uses the given Queries.
func NewExpenseRepository(queries *sqlc.Queries) *ExpenseRepository {
	return &ExpenseRepository{queries: queries}
}

func (r *ExpenseRepository) queriesFor(ctx context.Context) *sqlc.Queries {
	if tx, ok := TxFromContext(ctx); ok {
		return sqlc.New(tx)
	}
	return r.queries
}

func expenseTypeToDomain(s string) domain.ExpenseType {
	switch s {
	case "rent":
		return domain.ExpenseRent
	case "salary":
		return domain.ExpenseSalary
	case "supplier":
		return domain.ExpenseSupplier
	case "misc":
		return domain.ExpenseMisc
	}
	return domain.ExpenseMisc
}

func expenseRowToDomain(row sqlc.Expense) domain.Expense {
	var desc *string
	if row.Description.Valid {
		desc = &row.Description.String
	}
	var period time.Time
	if row.Period.Valid {
		period = row.Period.Time
	}
	var createdAt time.Time
	if row.CreatedAt.Valid {
		createdAt = row.CreatedAt.Time
	}
	return domain.Expense{
		ID:          pgtypeToUUID(row.ID),
		Type:        expenseTypeToDomain(row.Type),
		Amount:      numericToFloat(row.Amount),
		Description: desc,
		Period:      period,
		CreatedAt:   createdAt,
	}
}

func (r *ExpenseRepository) GetByID(ctx context.Context, userID, id uuid.UUID) (*domain.Expense, error) {
	row, err := r.queriesFor(ctx).GetExpense(ctx, sqlc.GetExpenseParams{ID: uuidToPgtype(id), UserID: uuidToPgtype(userID)})
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, nil
		}
		return nil, err
	}
	e := expenseRowToDomain(row)
	return &e, nil
}

func (r *ExpenseRepository) List(ctx context.Context, userID uuid.UUID, from, to *time.Time, typeFilter *domain.ExpenseType) ([]domain.Expense, error) {
	arg := sqlc.ListExpensesParams{UserID: uuidToPgtype(userID)}
	if from != nil {
		arg.Column2 = pgtype.Date{Time: *from, Valid: true}
	}
	if to != nil {
		arg.Column3 = pgtype.Date{Time: *to, Valid: true}
	}
	if typeFilter != nil {
		arg.Column4 = string(*typeFilter)
	}
	rows, err := r.queriesFor(ctx).ListExpenses(ctx, arg)
	if err != nil {
		return nil, err
	}
	out := make([]domain.Expense, 0, len(rows))
	for _, row := range rows {
		out = append(out, expenseRowToDomain(row))
	}
	return out, nil
}

func (r *ExpenseRepository) Create(ctx context.Context, userID uuid.UUID, e domain.Expense) (*domain.Expense, error) {
	arg := sqlc.CreateExpenseParams{
		UserID: uuidToPgtype(userID),
		Type:   string(e.Type),
		Amount: floatToNumeric(e.Amount),
		Period: pgtype.Date{Time: e.Period, Valid: true},
	}
	if e.Description != nil {
		arg.Description = pgtype.Text{String: *e.Description, Valid: true}
	}
	row, err := r.queriesFor(ctx).CreateExpense(ctx, arg)
	if err != nil {
		return nil, err
	}
	out := expenseRowToDomain(row)
	return &out, nil
}

func (r *ExpenseRepository) Update(ctx context.Context, userID uuid.UUID, e domain.Expense) error {
	arg := sqlc.UpdateExpenseParams{
		ID:     uuidToPgtype(e.ID),
		UserID: uuidToPgtype(userID),
		Type:   pgtype.Text{String: string(e.Type), Valid: true},
		Amount: floatToNumeric(e.Amount),
		Period: pgtype.Date{Time: e.Period, Valid: true},
	}
	if e.Description != nil {
		arg.Description = pgtype.Text{String: *e.Description, Valid: true}
	}
	_, err := r.queriesFor(ctx).UpdateExpense(ctx, arg)
	return err
}

func (r *ExpenseRepository) Delete(ctx context.Context, userID, id uuid.UUID) error {
	return r.queriesFor(ctx).DeleteExpense(ctx, sqlc.DeleteExpenseParams{ID: uuidToPgtype(id), UserID: uuidToPgtype(userID)})
}
