package app

import (
	"context"
	"time"

	"github.com/google/uuid"
	"github.com/inventario/backend/internal/domain"
	"github.com/inventario/backend/internal/ports"
)

// GetPurchasesMonthly returns total purchases (confirmed/received) in the period (scoped by user).
func GetPurchasesMonthly(ctx context.Context, repo ports.ReportRepository, userID uuid.UUID, from, to time.Time) (float64, error) {
	return repo.PurchasesMonthly(ctx, userID, from, to)
}

// GetSalesMonthly returns total sales in the period (scoped by user).
func GetSalesMonthly(ctx context.Context, repo ports.ReportRepository, userID uuid.UUID, from, to time.Time) (float64, error) {
	return repo.SalesMonthly(ctx, userID, from, to)
}

// GetExpensesByPeriod returns total expenses in the period (scoped by user).
func GetExpensesByPeriod(ctx context.Context, repo ports.ReportRepository, userID uuid.UUID, from, to time.Time, typeFilter *domain.ExpenseType) (float64, error) {
	return repo.ExpensesByPeriod(ctx, userID, from, to, typeFilter)
}

// GetTopProducts returns top products by quantity sold in the period (scoped by user).
func GetTopProducts(ctx context.Context, repo ports.ReportRepository, userID uuid.UUID, from, to time.Time, limit int) ([]domain.ReportTopProductRow, error) {
	if limit <= 0 {
		limit = 10
	}
	if limit > 100 {
		limit = 100
	}
	return repo.TopProducts(ctx, userID, from, to, limit)
}

// GetLowStock returns products with current stock below min_stock (scoped by user).
func GetLowStock(ctx context.Context, repo ports.ReportRepository, userID uuid.UUID) ([]domain.ReportLowStockRow, error) {
	return repo.LowStock(ctx, userID)
}

// GetEvolutionMonthly returns monthly sales and purchases totals in the range (scoped by user).
func GetEvolutionMonthly(ctx context.Context, repo ports.ReportRepository, userID uuid.UUID, from, to time.Time) ([]domain.ReportEvolutionRow, error) {
	return repo.EvolutionMonthly(ctx, userID, from, to)
}
