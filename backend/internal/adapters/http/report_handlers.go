package http

import (
	"encoding/json"
	"net/http"
	"strconv"
	"time"

	"github.com/inventario/backend/internal/app"
	"github.com/inventario/backend/internal/domain"
	apperr "github.com/inventario/backend/internal/pkg/errors"
	"github.com/inventario/backend/internal/ports"
)

// ReportHandlers holds dependencies for report endpoints.
type ReportHandlers struct {
	ReportRepo ports.ReportRepository
}

func parseDateRange(r *http.Request) (from, to time.Time, err error) {
	fromStr := r.URL.Query().Get("from")
	toStr := r.URL.Query().Get("to")
	if fromStr == "" || toStr == "" {
		// default: current month
		now := time.Now()
		from = time.Date(now.Year(), now.Month(), 1, 0, 0, 0, 0, time.UTC)
		to = now
		return from, to, nil
	}
	from, err = time.ParseInLocation("2006-01-02", fromStr, time.UTC)
	if err != nil {
		return from, to, err
	}
	to, err = time.ParseInLocation("2006-01-02", toStr, time.UTC)
	if err != nil {
		return from, to, err
	}
	// Incluir el día completo "to": hasta 23:59:59.999
	to = to.Add(24*time.Hour - time.Nanosecond)
	return from, to, nil
}

// ReportPurchases handles GET /reports/purchases?from=&to=.
func (h *ReportHandlers) ReportPurchases(w http.ResponseWriter, r *http.Request) {
	u := UserFromContext(r.Context())
	if u == nil {
		RespondError(w, r, apperr.NewUnauthorized("authentication required"))
		return
	}
	from, to, err := parseDateRange(r)
	if err != nil {
		RespondError(w, r, apperr.NewValidation("from and to must be YYYY-MM-DD", err))
		return
	}
	total, err := app.GetPurchasesMonthly(r.Context(), h.ReportRepo, u.ID, from, to)
	if err != nil {
		RespondError(w, r, apperr.NewInternal("report purchases", err))
		return
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(map[string]interface{}{"total": total, "from": from.Format("2006-01-02"), "to": to.Format("2006-01-02")})
}

// ReportSales handles GET /reports/sales?from=&to=.
func (h *ReportHandlers) ReportSales(w http.ResponseWriter, r *http.Request) {
	u := UserFromContext(r.Context())
	if u == nil {
		RespondError(w, r, apperr.NewUnauthorized("authentication required"))
		return
	}
	from, to, err := parseDateRange(r)
	if err != nil {
		RespondError(w, r, apperr.NewValidation("from and to must be YYYY-MM-DD", err))
		return
	}
	total, err := app.GetSalesMonthly(r.Context(), h.ReportRepo, u.ID, from, to)
	if err != nil {
		RespondError(w, r, apperr.NewInternal("report sales", err))
		return
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(map[string]interface{}{"total": total, "from": from.Format("2006-01-02"), "to": to.Format("2006-01-02")})
}

// ReportExpenses handles GET /reports/expenses?from=&to=&type=.
func (h *ReportHandlers) ReportExpenses(w http.ResponseWriter, r *http.Request) {
	u := UserFromContext(r.Context())
	if u == nil {
		RespondError(w, r, apperr.NewUnauthorized("authentication required"))
		return
	}
	from, to, err := parseDateRange(r)
	if err != nil {
		RespondError(w, r, apperr.NewValidation("from and to must be YYYY-MM-DD", err))
		return
	}
	var typeFilter *domain.ExpenseType
	if v := r.URL.Query().Get("type"); v != "" {
		t := domain.ExpenseType(v)
		typeFilter = &t
	}
	total, err := app.GetExpensesByPeriod(r.Context(), h.ReportRepo, u.ID, from, to, typeFilter)
	if err != nil {
		RespondError(w, r, apperr.NewInternal("report expenses", err))
		return
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(map[string]interface{}{"total": total, "from": from.Format("2006-01-02"), "to": to.Format("2006-01-02")})
}

// ReportTopProducts handles GET /reports/top-products?from=&to=&limit=.
func (h *ReportHandlers) ReportTopProducts(w http.ResponseWriter, r *http.Request) {
	u := UserFromContext(r.Context())
	if u == nil {
		RespondError(w, r, apperr.NewUnauthorized("authentication required"))
		return
	}
	from, to, err := parseDateRange(r)
	if err != nil {
		RespondError(w, r, apperr.NewValidation("from and to must be YYYY-MM-DD", err))
		return
	}
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	list, err := app.GetTopProducts(r.Context(), h.ReportRepo, u.ID, from, to, limit)
	if err != nil {
		RespondError(w, r, apperr.NewInternal("report top products", err))
		return
	}
	out := make([]map[string]interface{}, 0, len(list))
	for _, row := range list {
		out = append(out, map[string]interface{}{
			"product_id":     row.ProductID.String(),
			"sku":            row.SKU,
			"name":           row.Name,
			"total_quantity": row.TotalQuantity,
		})
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(out)
}

// ReportLowStock handles GET /reports/low-stock.
func (h *ReportHandlers) ReportLowStock(w http.ResponseWriter, r *http.Request) {
	u := UserFromContext(r.Context())
	if u == nil {
		RespondError(w, r, apperr.NewUnauthorized("authentication required"))
		return
	}
	list, err := app.GetLowStock(r.Context(), h.ReportRepo, u.ID)
	if err != nil {
		RespondError(w, r, apperr.NewInternal("report low stock", err))
		return
	}
	out := make([]map[string]interface{}, 0, len(list))
	for _, row := range list {
		out = append(out, map[string]interface{}{
			"product_id":    row.ProductID.String(),
			"sku":           row.SKU,
			"name":          row.Name,
			"min_stock":     row.MinStock,
			"unit":          row.Unit,
			"current_stock": row.CurrentStock,
		})
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(out)
}

// ReportEvolution handles GET /reports/evolution?from=&to=.
func (h *ReportHandlers) ReportEvolution(w http.ResponseWriter, r *http.Request) {
	u := UserFromContext(r.Context())
	if u == nil {
		RespondError(w, r, apperr.NewUnauthorized("authentication required"))
		return
	}
	from, to, err := parseDateRange(r)
	if err != nil {
		RespondError(w, r, apperr.NewValidation("from and to must be YYYY-MM-DD", err))
		return
	}
	list, err := app.GetEvolutionMonthly(r.Context(), h.ReportRepo, u.ID, from, to)
	if err != nil {
		RespondError(w, r, apperr.NewInternal("report evolution", err))
		return
	}
	out := make([]map[string]interface{}, 0, len(list))
	for _, row := range list {
		out = append(out, map[string]interface{}{
			"month":           row.Month.Format("2006-01"),
			"sales_total":     row.SalesTotal,
			"purchases_total": row.PurchasesTotal,
		})
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(out)
}
