package postgres

import (
	"context"
	"time"

	"github.com/google/uuid"
	"github.com/inventario/backend/internal/adapters/postgres/sqlc"
	"github.com/inventario/backend/internal/domain"
	"github.com/jackc/pgx/v5/pgtype"
)

// ReportRepository implements ports.ReportRepository using sqlc report queries.
type ReportRepository struct {
	queries *sqlc.Queries
}

// NewReportRepository returns a ReportRepository that uses the given Queries.
func NewReportRepository(queries *sqlc.Queries) *ReportRepository {
	return &ReportRepository{queries: queries}
}

func (r *ReportRepository) PurchasesMonthly(ctx context.Context, userID uuid.UUID, from, to time.Time) (float64, error) {
	n, err := r.queries.ReportPurchasesMonthly(ctx, sqlc.ReportPurchasesMonthlyParams{
		UserID:        uuidToPgtype(userID),
		ConfirmedAt:   pgtype.Timestamptz{Time: from, Valid: true},
		ConfirmedAt_2: pgtype.Timestamptz{Time: to, Valid: true},
	})
	if err != nil {
		return 0, err
	}
	return numericToFloat(n), nil
}

func (r *ReportRepository) SalesMonthly(ctx context.Context, userID uuid.UUID, from, to time.Time) (float64, error) {
	n, err := r.queries.ReportSalesMonthly(ctx, sqlc.ReportSalesMonthlyParams{
		UserID:      uuidToPgtype(userID),
		CreatedAt:   pgtype.Timestamptz{Time: from, Valid: true},
		CreatedAt_2: pgtype.Timestamptz{Time: to, Valid: true},
	})
	if err != nil {
		return 0, err
	}
	return numericToFloat(n), nil
}

func (r *ReportRepository) ExpensesByPeriod(ctx context.Context, userID uuid.UUID, from, to time.Time, typeFilter *domain.ExpenseType) (float64, error) {
	arg := sqlc.ReportExpensesByPeriodParams{
		UserID:   uuidToPgtype(userID),
		Period:   pgtype.Date{Time: from, Valid: true},
		Period_2: pgtype.Date{Time: to, Valid: true},
	}
	if typeFilter != nil {
		arg.Column4 = string(*typeFilter)
	}
	n, err := r.queries.ReportExpensesByPeriod(ctx, arg)
	if err != nil {
		return 0, err
	}
	return numericToFloat(n), nil
}

func (r *ReportRepository) TopProducts(ctx context.Context, userID uuid.UUID, from, to time.Time, limit int) ([]domain.ReportTopProductRow, error) {
	rows, err := r.queries.ReportTopProducts(ctx, sqlc.ReportTopProductsParams{
		UserID:      uuidToPgtype(userID),
		CreatedAt:   pgtype.Timestamptz{Time: from, Valid: true},
		CreatedAt_2: pgtype.Timestamptz{Time: to, Valid: true},
		Limit:       int32(limit),
	})
	if err != nil {
		return nil, err
	}
	out := make([]domain.ReportTopProductRow, 0, len(rows))
	for _, row := range rows {
		out = append(out, domain.ReportTopProductRow{
			ProductID:     pgtypeToUUID(row.ID),
			SKU:           row.Sku,
			Name:          row.Name,
			TotalQuantity: numericToFloat(row.TotalQuantity),
		})
	}
	return out, nil
}

func (r *ReportRepository) LowStock(ctx context.Context, userID uuid.UUID) ([]domain.ReportLowStockRow, error) {
	rows, err := r.queries.ReportLowStock(ctx, uuidToPgtype(userID))
	if err != nil {
		return nil, err
	}
	out := make([]domain.ReportLowStockRow, 0, len(rows))
	for _, row := range rows {
		out = append(out, domain.ReportLowStockRow{
			ProductID:    pgtypeToUUID(row.ID),
			SKU:          row.Sku,
			Name:         row.Name,
			MinStock:     numericToFloat(row.MinStock),
			Unit:         row.Unit,
			CurrentStock: numericToFloat(row.CurrentStock),
		})
	}
	return out, nil
}

func (r *ReportRepository) EvolutionMonthly(ctx context.Context, userID uuid.UUID, from, to time.Time) ([]domain.ReportEvolutionRow, error) {
	arg := sqlc.ReportEvolutionMonthlyParams{
		Column1: pgtype.Date{Time: from, Valid: true},
		Column2: pgtype.Date{Time: to, Valid: true},
		UserID:  uuidToPgtype(userID),
	}
	rows, err := r.queries.ReportEvolutionMonthly(ctx, arg)
	if err != nil {
		return nil, err
	}
	out := make([]domain.ReportEvolutionRow, 0, len(rows))
	for _, row := range rows {
		var month time.Time
		if row.Month.Valid {
			month = row.Month.Time
		}
		out = append(out, domain.ReportEvolutionRow{
			Month:          month,
			SalesTotal:     numericToFloat(row.SalesTotal),
			PurchasesTotal: numericToFloat(row.PurchasesTotal),
		})
	}
	return out, nil
}
