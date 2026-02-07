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

// SupplierHandlers holds dependencies for supplier endpoints.
type SupplierHandlers struct {
	SupplierRepo ports.SupplierRepository
}

func supplierToJSON(s *domain.Supplier) map[string]interface{} {
	m := map[string]interface{}{"id": s.ID.String(), "name": s.Name}
	if s.Contact != nil {
		m["contact"] = *s.Contact
	}
	if s.Email != nil {
		m["email"] = *s.Email
	}
	if s.Phone != nil {
		m["phone"] = *s.Phone
	}
	if s.Address != nil {
		m["address"] = *s.Address
	}
	return m
}

// ListSuppliers handles GET /suppliers.
func (h *SupplierHandlers) ListSuppliers(w http.ResponseWriter, r *http.Request) {
	u := UserFromContext(r.Context())
	if u == nil {
		RespondError(w, r, apperr.NewUnauthorized("authentication required"))
		return
	}
	list, err := app.ListSuppliers(r.Context(), h.SupplierRepo, u.ID)
	if err != nil {
		if e, ok := err.(*apperr.AppError); ok {
			RespondError(w, r, e)
			return
		}
		RespondError(w, r, apperr.NewInternal("list suppliers", err))
		return
	}
	out := make([]map[string]interface{}, 0, len(list))
	for i := range list {
		out = append(out, supplierToJSON(&list[i]))
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(out)
}

// GetSupplier handles GET /suppliers/:id.
func (h *SupplierHandlers) GetSupplier(w http.ResponseWriter, r *http.Request) {
	u := UserFromContext(r.Context())
	if u == nil {
		RespondError(w, r, apperr.NewUnauthorized("authentication required"))
		return
	}
	id, err := uuid.Parse(chi.URLParam(r, "id"))
	if err != nil {
		RespondError(w, r, apperr.NewValidation("invalid supplier id", err))
		return
	}
	s, err := app.GetSupplier(r.Context(), h.SupplierRepo, u.ID, id)
	if err != nil {
		if e, ok := err.(*apperr.AppError); ok {
			RespondError(w, r, e)
			return
		}
		RespondError(w, r, apperr.NewInternal("get supplier", err))
		return
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(supplierToJSON(s))
}

// CreateSupplier handles POST /suppliers.
func (h *SupplierHandlers) CreateSupplier(w http.ResponseWriter, r *http.Request) {
	u := UserFromContext(r.Context())
	if u == nil {
		RespondError(w, r, apperr.NewUnauthorized("authentication required"))
		return
	}
	var req struct {
		Name    string  `json:"name"`
		Contact *string `json:"contact"`
		Email   *string `json:"email"`
		Phone   *string `json:"phone"`
		Address *string `json:"address"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondError(w, r, apperr.NewValidation("invalid body", err))
		return
	}
	s := domain.Supplier{Name: req.Name, Contact: req.Contact, Email: req.Email, Phone: req.Phone, Address: req.Address}
	created, err := app.CreateSupplier(r.Context(), h.SupplierRepo, u.ID, s)
	if err != nil {
		if e, ok := err.(*apperr.AppError); ok {
			RespondError(w, r, e)
			return
		}
		RespondError(w, r, apperr.NewInternal("create supplier", err))
		return
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	_ = json.NewEncoder(w).Encode(supplierToJSON(created))
}

// UpdateSupplier handles PUT /suppliers/:id.
func (h *SupplierHandlers) UpdateSupplier(w http.ResponseWriter, r *http.Request) {
	u := UserFromContext(r.Context())
	if u == nil {
		RespondError(w, r, apperr.NewUnauthorized("authentication required"))
		return
	}
	id, err := uuid.Parse(chi.URLParam(r, "id"))
	if err != nil {
		RespondError(w, r, apperr.NewValidation("invalid supplier id", err))
		return
	}
	var req struct {
		Name    string  `json:"name"`
		Contact *string `json:"contact"`
		Email   *string `json:"email"`
		Phone   *string `json:"phone"`
		Address *string `json:"address"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondError(w, r, apperr.NewValidation("invalid body", err))
		return
	}
	s := domain.Supplier{ID: id, Name: req.Name, Contact: req.Contact, Email: req.Email, Phone: req.Phone, Address: req.Address}
	err = app.UpdateSupplier(r.Context(), h.SupplierRepo, u.ID, s)
	if err != nil {
		if e, ok := err.(*apperr.AppError); ok {
			RespondError(w, r, e)
			return
		}
		RespondError(w, r, apperr.NewInternal("update supplier", err))
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

// DeleteSupplier handles DELETE /suppliers/:id.
func (h *SupplierHandlers) DeleteSupplier(w http.ResponseWriter, r *http.Request) {
	u := UserFromContext(r.Context())
	if u == nil {
		RespondError(w, r, apperr.NewUnauthorized("authentication required"))
		return
	}
	id, err := uuid.Parse(chi.URLParam(r, "id"))
	if err != nil {
		RespondError(w, r, apperr.NewValidation("invalid supplier id", err))
		return
	}
	err = app.DeleteSupplier(r.Context(), h.SupplierRepo, u.ID, id)
	if err != nil {
		if e, ok := err.(*apperr.AppError); ok {
			RespondError(w, r, e)
			return
		}
		RespondError(w, r, apperr.NewInternal("delete supplier", err))
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
