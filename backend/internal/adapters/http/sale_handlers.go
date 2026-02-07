package http

import (
	"encoding/json"
	"net/http"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/inventario/backend/internal/app"
	"github.com/inventario/backend/internal/domain"
	apperr "github.com/inventario/backend/internal/pkg/errors"
	"github.com/inventario/backend/internal/ports"
)

func clientSaleReportToJSON(r *domain.ClientSaleReport) map[string]interface{} {
	items := make([]map[string]interface{}, 0, len(r.Items))
	for _, it := range r.Items {
		items = append(items, map[string]interface{}{
			"product_id":   it.ProductID.String(),
			"product_sku":  it.ProductSKU,
			"product_name": it.ProductName,
			"quantity":     it.Quantity,
			"unit_price":   it.UnitPrice,
			"subtotal":     it.Subtotal,
		})
	}
	return map[string]interface{}{
		"sale_id":     r.SaleID.String(),
		"client_name": r.ClientName,
		"total":       r.Total,
		"created_at":  r.CreatedAt,
		"items":       items,
	}
}

// SaleHandlers holds dependencies for sale endpoints.
type SaleHandlers struct {
	SaleRepo   ports.SaleRepository
	StockRepo  ports.StockRepository
	TxRunner   ports.TxRunner
}

func saleToJSON(s *domain.Sale) map[string]interface{} {
	m := map[string]interface{}{
		"id":         s.ID.String(),
		"total":      s.Total,
		"created_at": s.CreatedAt,
	}
	if s.ClientName != nil {
		m["client_name"] = *s.ClientName
	}
	if s.UserID != nil {
		m["user_id"] = s.UserID.String()
	}
	items := make([]map[string]interface{}, 0, len(s.Items))
	for _, it := range s.Items {
		items = append(items, map[string]interface{}{
			"product_id": it.ProductID.String(),
			"quantity":   it.Quantity,
			"unit_price": it.UnitPrice,
		})
	}
	m["items"] = items
	return m
}

// RegisterSale handles POST /sales.
func (h *SaleHandlers) RegisterSale(w http.ResponseWriter, r *http.Request) {
	u := UserFromContext(r.Context())
	if u == nil {
		RespondError(w, r, apperr.NewUnauthorized("authentication required"))
		return
	}
	var req struct {
		ClientName *string           `json:"client_name"`
		Items      []domain.SaleItem `json:"items"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondError(w, r, apperr.NewValidation("invalid body", err))
		return
	}
	created, err := app.RegisterSale(r.Context(), h.TxRunner, h.SaleRepo, h.StockRepo, u.ID, req.ClientName, req.Items)
	if err != nil {
		if e, ok := err.(*apperr.AppError); ok {
			RespondError(w, r, e)
			return
		}
		RespondError(w, r, apperr.NewInternal("register sale", err))
		return
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	_ = json.NewEncoder(w).Encode(saleToJSON(created))
}

// GetSale handles GET /sales/:id.
func (h *SaleHandlers) GetSale(w http.ResponseWriter, r *http.Request) {
	u := UserFromContext(r.Context())
	if u == nil {
		RespondError(w, r, apperr.NewUnauthorized("authentication required"))
		return
	}
	id, err := uuid.Parse(chi.URLParam(r, "id"))
	if err != nil {
		RespondError(w, r, apperr.NewValidation("invalid id", err))
		return
	}
	s, err := app.GetSale(r.Context(), h.SaleRepo, u.ID, id)
	if err != nil {
		if e, ok := err.(*apperr.AppError); ok {
			RespondError(w, r, e)
			return
		}
		RespondError(w, r, apperr.NewInternal("get sale", err))
		return
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(saleToJSON(s))
}

// ListSales handles GET /sales. Query: from, to (ISO date).
func (h *SaleHandlers) ListSales(w http.ResponseWriter, r *http.Request) {
	u := UserFromContext(r.Context())
	if u == nil {
		RespondError(w, r, apperr.NewUnauthorized("authentication required"))
		return
	}
	var from, to *time.Time
	if v := r.URL.Query().Get("from"); v != "" {
		t, err := time.Parse(time.RFC3339, v)
		if err == nil {
			from = &t
		}
	}
	if v := r.URL.Query().Get("to"); v != "" {
		t, err := time.Parse(time.RFC3339, v)
		if err == nil {
			to = &t
		}
	}
	list, err := app.ListSales(r.Context(), h.SaleRepo, u.ID, from, to)
	if err != nil {
		if e, ok := err.(*apperr.AppError); ok {
			RespondError(w, r, e)
			return
		}
		RespondError(w, r, apperr.NewInternal("list sales", err))
		return
	}
	out := make([]map[string]interface{}, 0, len(list))
	for i := range list {
		out = append(out, saleToJSON(&list[i]))
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(out)
}

// GetClientHistory handles GET /clients/history?client=Name. Returns all sales for the client with full item details.
func (h *SaleHandlers) GetClientHistory(w http.ResponseWriter, r *http.Request) {
	u := UserFromContext(r.Context())
	if u == nil {
		RespondError(w, r, apperr.NewUnauthorized("authentication required"))
		return
	}
	clientName := r.URL.Query().Get("client")
	if clientName == "" {
		RespondError(w, r, apperr.NewValidation("query param 'client' is required", nil))
		return
	}
	reports, err := app.GetClientSales(r.Context(), h.SaleRepo, u.ID, clientName)
	if err != nil {
		RespondError(w, r, apperr.NewInternal("get client sales", err))
		return
	}
	out := make([]map[string]interface{}, 0, len(reports))
	for i := range reports {
		out = append(out, clientSaleReportToJSON(&reports[i]))
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(out)
}
