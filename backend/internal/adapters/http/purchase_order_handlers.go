package http

import (
	"encoding/json"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/inventario/backend/internal/app"
	"github.com/inventario/backend/internal/domain"
	apperr "github.com/inventario/backend/internal/pkg/errors"
	"github.com/inventario/backend/internal/ports"
)

// PurchaseOrderHandlers holds dependencies for purchase order endpoints.
type PurchaseOrderHandlers struct {
	PORepo    ports.PurchaseOrderRepository
	StockRepo ports.StockRepository
	TxRunner  ports.TxRunner
}

func purchaseOrderToJSON(po *domain.PurchaseOrder) map[string]interface{} {
	m := map[string]interface{}{
		"id":          po.ID.String(),
		"supplier_id": po.SupplierID.String(),
		"status":      po.Status,
		"total":       po.Total,
		"created_at":  po.CreatedAt,
		"updated_at":  po.UpdatedAt,
	}
	if po.ConfirmedAt != nil {
		m["confirmed_at"] = *po.ConfirmedAt
	}
	items := make([]map[string]interface{}, 0, len(po.Items))
	for _, it := range po.Items {
		items = append(items, map[string]interface{}{
			"id":         it.ID.String(),
			"product_id": it.ProductID.String(),
			"quantity":   it.Quantity,
			"unit_price": it.UnitPrice,
		})
	}
	m["items"] = items
	return m
}

// ListPurchaseOrders handles GET /purchase-orders. Query: status (optional).
func (h *PurchaseOrderHandlers) ListPurchaseOrders(w http.ResponseWriter, r *http.Request) {
	u := UserFromContext(r.Context())
	if u == nil {
		RespondError(w, r, apperr.NewUnauthorized("authentication required"))
		return
	}
	var status *string
	if v := r.URL.Query().Get("status"); v != "" {
		status = &v
	}
	list, err := app.ListPurchaseOrders(r.Context(), h.PORepo, u.ID, status)
	if err != nil {
		if e, ok := err.(*apperr.AppError); ok {
			RespondError(w, r, e)
			return
		}
		RespondError(w, r, apperr.NewInternal("list purchase orders", err))
		return
	}
	out := make([]map[string]interface{}, 0, len(list))
	for i := range list {
		out = append(out, purchaseOrderToJSON(&list[i]))
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(out)
}

// GetPurchaseOrder handles GET /purchase-orders/:id.
func (h *PurchaseOrderHandlers) GetPurchaseOrder(w http.ResponseWriter, r *http.Request) {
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
	po, err := app.GetPurchaseOrder(r.Context(), h.PORepo, u.ID, id)
	if err != nil {
		if e, ok := err.(*apperr.AppError); ok {
			RespondError(w, r, e)
			return
		}
		RespondError(w, r, apperr.NewInternal("get purchase order", err))
		return
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(purchaseOrderToJSON(po))
}

// CreatePurchaseOrder handles POST /purchase-orders.
func (h *PurchaseOrderHandlers) CreatePurchaseOrder(w http.ResponseWriter, r *http.Request) {
	u := UserFromContext(r.Context())
	if u == nil {
		RespondError(w, r, apperr.NewUnauthorized("authentication required"))
		return
	}
	var req struct {
		SupplierID uuid.UUID `json:"supplier_id"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondError(w, r, apperr.NewValidation("invalid body", err))
		return
	}
	created, err := app.CreatePurchaseOrder(r.Context(), h.PORepo, u.ID, req.SupplierID)
	if err != nil {
		if e, ok := err.(*apperr.AppError); ok {
			RespondError(w, r, e)
			return
		}
		RespondError(w, r, apperr.NewInternal("create purchase order", err))
		return
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	_ = json.NewEncoder(w).Encode(purchaseOrderToJSON(created))
}

// AddPurchaseOrderItem handles POST /purchase-orders/:id/items.
func (h *PurchaseOrderHandlers) AddPurchaseOrderItem(w http.ResponseWriter, r *http.Request) {
	u := UserFromContext(r.Context())
	if u == nil {
		RespondError(w, r, apperr.NewUnauthorized("authentication required"))
		return
	}
	orderID, err := uuid.Parse(chi.URLParam(r, "id"))
	if err != nil {
		RespondError(w, r, apperr.NewValidation("invalid id", err))
		return
	}
	var req struct {
		ProductID uuid.UUID `json:"product_id"`
		Quantity  float64  `json:"quantity"`
		UnitPrice float64  `json:"unit_price"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondError(w, r, apperr.NewValidation("invalid body", err))
		return
	}
	err = app.AddPurchaseOrderItem(r.Context(), h.PORepo, u.ID, orderID, req.ProductID, req.Quantity, req.UnitPrice)
	if err != nil {
		if e, ok := err.(*apperr.AppError); ok {
			RespondError(w, r, e)
			return
		}
		RespondError(w, r, apperr.NewInternal("add item", err))
		return
	}
	w.WriteHeader(http.StatusCreated)
}

// ConfirmPurchaseOrder handles POST /purchase-orders/:id/confirm.
func (h *PurchaseOrderHandlers) ConfirmPurchaseOrder(w http.ResponseWriter, r *http.Request) {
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
	err = app.ConfirmPurchaseOrder(r.Context(), h.TxRunner, h.PORepo, h.StockRepo, u.ID, id)
	if err != nil {
		if e, ok := err.(*apperr.AppError); ok {
			RespondError(w, r, e)
			return
		}
		RespondError(w, r, apperr.NewInternal("confirm purchase order", err))
		return
	}
	w.WriteHeader(http.StatusOK)
}

// ReceivePurchaseOrder handles POST /purchase-orders/:id/receive.
func (h *PurchaseOrderHandlers) ReceivePurchaseOrder(w http.ResponseWriter, r *http.Request) {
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
	err = app.ReceivePurchaseOrder(r.Context(), h.PORepo, u.ID, id)
	if err != nil {
		if e, ok := err.(*apperr.AppError); ok {
			RespondError(w, r, e)
			return
		}
		RespondError(w, r, apperr.NewInternal("receive purchase order", err))
		return
	}
	w.WriteHeader(http.StatusOK)
}

// CancelPurchaseOrder handles POST /purchase-orders/:id/cancel.
func (h *PurchaseOrderHandlers) CancelPurchaseOrder(w http.ResponseWriter, r *http.Request) {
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
	err = app.CancelPurchaseOrder(r.Context(), h.TxRunner, h.PORepo, h.StockRepo, u.ID, id)
	if err != nil {
		if e, ok := err.(*apperr.AppError); ok {
			RespondError(w, r, e)
			return
		}
		RespondError(w, r, apperr.NewInternal("cancel purchase order", err))
		return
	}
	w.WriteHeader(http.StatusOK)
}
