package http

import (
	"encoding/json"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/inventario/backend/internal/app"
	"github.com/inventario/backend/internal/domain"
	apperr "github.com/inventario/backend/internal/pkg/errors"
	"github.com/inventario/backend/internal/ports"
)

// ProductHandlers holds dependencies for product endpoints.
type ProductHandlers struct {
	ProductRepo ports.ProductRepository
	StockRepo   ports.StockRepository
}

// CreateProductRequest is the JSON body for POST /products.
type CreateProductRequest struct {
	SKU          string   `json:"sku"`
	Name         string   `json:"name"`
	Description  string   `json:"description"`
	Unit         string   `json:"unit"`
	UnitPrice    *float64 `json:"unit_price"`
	MinStock     float64  `json:"min_stock"`
	MaxStock     *float64 `json:"max_stock"`
	InitialStock float64  `json:"initial_stock"`
}

// UpdateProductRequest is the JSON body for PUT /products/:id.
type UpdateProductRequest struct {
	SKU         string   `json:"sku"`
	Name        string   `json:"name"`
	Description string   `json:"description"`
	Unit        string   `json:"unit"`
	UnitPrice   *float64 `json:"unit_price"`
	MinStock    float64  `json:"min_stock"`
	MaxStock    *float64 `json:"max_stock"`
}

func productToJSON(p *domain.Product) map[string]interface{} {
	m := map[string]interface{}{
		"id":        p.ID.String(),
		"sku":       p.SKU,
		"name":      p.Name,
		"unit":      p.Unit,
		"min_stock": p.MinStock,
	}
	if p.Description != "" {
		m["description"] = p.Description
	}
	if p.UnitPrice != nil {
		m["unit_price"] = *p.UnitPrice
	}
	if p.MaxStock != nil {
		m["max_stock"] = *p.MaxStock
	}
	return m
}

// ListProducts handles GET /products. Query: name, sku (optional filters).
func (h *ProductHandlers) ListProducts(w http.ResponseWriter, r *http.Request) {
	u := UserFromContext(r.Context())
	if u == nil {
		RespondError(w, r, apperr.NewUnauthorized("authentication required"))
		return
	}
	var nameFilter, skuFilter *string
	if v := r.URL.Query().Get("name"); v != "" {
		nameFilter = &v
	}
	if v := r.URL.Query().Get("sku"); v != "" {
		skuFilter = &v
	}
	list, err := app.ListProducts(r.Context(), h.ProductRepo, u.ID, nameFilter, skuFilter)
	if err != nil {
		if e, ok := err.(*apperr.AppError); ok {
			RespondError(w, r, e)
			return
		}
		RespondError(w, r, apperr.NewInternal("list products", err))
		return
	}
	out := make([]map[string]interface{}, 0, len(list))
	for i := range list {
		out = append(out, productToJSON(&list[i]))
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(out)
}

// GetProduct handles GET /products/:id.
func (h *ProductHandlers) GetProduct(w http.ResponseWriter, r *http.Request) {
	u := UserFromContext(r.Context())
	if u == nil {
		RespondError(w, r, apperr.NewUnauthorized("authentication required"))
		return
	}
	idStr := chi.URLParam(r, "id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		RespondError(w, r, apperr.NewValidation("invalid product id", err))
		return
	}
	p, err := app.GetProduct(r.Context(), h.ProductRepo, u.ID, id)
	if err != nil {
		if e, ok := err.(*apperr.AppError); ok {
			RespondError(w, r, e)
			return
		}
		RespondError(w, r, apperr.NewInternal("get product", err))
		return
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(productToJSON(p))
}

// CreateProduct handles POST /products.
func (h *ProductHandlers) CreateProduct(w http.ResponseWriter, r *http.Request) {
	u := UserFromContext(r.Context())
	if u == nil {
		RespondError(w, r, apperr.NewUnauthorized("authentication required"))
		return
	}
	var req CreateProductRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondError(w, r, apperr.NewValidation("invalid body", err))
		return
	}
	p := domain.Product{
		SKU:         req.SKU,
		Name:        req.Name,
		Description: req.Description,
		Unit:        req.Unit,
		UnitPrice:   req.UnitPrice,
		MinStock:    req.MinStock,
		MaxStock:    req.MaxStock,
	}
	if p.Unit == "" {
		p.Unit = "unit"
	}
	created, err := app.CreateProduct(r.Context(), h.ProductRepo, h.StockRepo, u.ID, p, req.InitialStock)
	if err != nil {
		if e, ok := err.(*apperr.AppError); ok {
			RespondError(w, r, e)
			return
		}
		RespondError(w, r, apperr.NewInternal("create product", err))
		return
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	_ = json.NewEncoder(w).Encode(productToJSON(created))
}

// UpdateProduct handles PUT /products/:id.
func (h *ProductHandlers) UpdateProduct(w http.ResponseWriter, r *http.Request) {
	u := UserFromContext(r.Context())
	if u == nil {
		RespondError(w, r, apperr.NewUnauthorized("authentication required"))
		return
	}
	idStr := chi.URLParam(r, "id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		RespondError(w, r, apperr.NewValidation("invalid product id", err))
		return
	}
	var req UpdateProductRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondError(w, r, apperr.NewValidation("invalid body", err))
		return
	}
	p := domain.Product{
		ID:          id,
		SKU:         req.SKU,
		Name:        req.Name,
		Description: req.Description,
		Unit:        req.Unit,
		UnitPrice:   req.UnitPrice,
		MinStock:    req.MinStock,
		MaxStock:    req.MaxStock,
	}
	if p.Unit == "" {
		p.Unit = "unit"
	}
	err = app.UpdateProduct(r.Context(), h.ProductRepo, u.ID, p)
	if err != nil {
		if e, ok := err.(*apperr.AppError); ok {
			RespondError(w, r, e)
			return
		}
		RespondError(w, r, apperr.NewInternal("update product", err))
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

// DeleteProduct handles DELETE /products/:id.
func (h *ProductHandlers) DeleteProduct(w http.ResponseWriter, r *http.Request) {
	u := UserFromContext(r.Context())
	if u == nil {
		RespondError(w, r, apperr.NewUnauthorized("authentication required"))
		return
	}
	idStr := chi.URLParam(r, "id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		RespondError(w, r, apperr.NewValidation("invalid product id", err))
		return
	}
	err = app.DeleteProduct(r.Context(), h.ProductRepo, u.ID, id)
	if err != nil {
		if e, ok := err.(*apperr.AppError); ok {
			RespondError(w, r, e)
			return
		}
		RespondError(w, r, apperr.NewInternal("delete product", err))
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

// GetProductStock handles GET /products/:id/stock.
func (h *ProductHandlers) GetProductStock(w http.ResponseWriter, r *http.Request) {
	idStr := chi.URLParam(r, "id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		RespondError(w, r, apperr.NewValidation("invalid product id", err))
		return
	}
	stock, err := app.GetProductStock(r.Context(), h.StockRepo, id)
	if err != nil {
		RespondError(w, r, apperr.NewInternal("get stock", err))
		return
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(map[string]interface{}{"current_stock": stock})
}

// ListProductMovements handles GET /products/:id/movements. Query: limit, offset.
func (h *ProductHandlers) ListProductMovements(w http.ResponseWriter, r *http.Request) {
	idStr := chi.URLParam(r, "id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		RespondError(w, r, apperr.NewValidation("invalid product id", err))
		return
	}
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	offset, _ := strconv.Atoi(r.URL.Query().Get("offset"))
	list, err := app.ListProductMovements(r.Context(), h.StockRepo, id, limit, offset)
	if err != nil {
		RespondError(w, r, apperr.NewInternal("list movements", err))
		return
	}
	out := make([]map[string]interface{}, 0, len(list))
	for i := range list {
		m := list[i]
		row := map[string]interface{}{
			"id":         m.ID.String(),
			"product_id": m.ProductID.String(),
			"type":       m.Type,
			"quantity":   m.Quantity,
			"created_at": m.CreatedAt,
		}
		if m.ReferenceType != nil {
			row["reference_type"] = *m.ReferenceType
		}
		if m.ReferenceID != nil {
			row["reference_id"] = m.ReferenceID.String()
		}
		if m.UserID != nil {
			row["user_id"] = m.UserID.String()
		}
		out = append(out, row)
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(out)
}
