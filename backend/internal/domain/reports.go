package domain

import (
	"time"

	"github.com/google/uuid"
)

// ReportTopProductRow is one row of top-products report.
type ReportTopProductRow struct {
	ProductID     uuid.UUID
	SKU           string
	Name          string
	TotalQuantity float64
}

// ReportLowStockRow is one row of low-stock report.
type ReportLowStockRow struct {
	ProductID    uuid.UUID
	SKU          string
	Name         string
	MinStock     float64
	Unit         string
	CurrentStock float64
}

// ReportEvolutionRow is one row of monthly evolution report.
type ReportEvolutionRow struct {
	Month          time.Time
	SalesTotal     float64
	PurchasesTotal float64
}
