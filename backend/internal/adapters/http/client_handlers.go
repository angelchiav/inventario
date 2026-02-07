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

// ClientHandlers holds dependencies for client endpoints.
type ClientHandlers struct {
	ClientRepo ports.ClientRepository
}

func clientToJSON(c *domain.Client) map[string]interface{} {
	m := map[string]interface{}{
		"id":         c.ID.String(),
		"name":       c.Name,
		"created_at": c.CreatedAt,
		"updated_at": c.UpdatedAt,
	}
	if c.Email != nil {
		m["email"] = *c.Email
	}
	if c.Phone != nil {
		m["phone"] = *c.Phone
	}
	if c.Address != nil {
		m["address"] = *c.Address
	}
	if c.Rut != nil {
		m["rut"] = *c.Rut
	}
	if c.Notes != nil {
		m["notes"] = *c.Notes
	}
	return m
}

// ListClients handles GET /clients. Query: q (search name/email/phone), email, phone.
func (h *ClientHandlers) ListClients(w http.ResponseWriter, r *http.Request) {
	u := UserFromContext(r.Context())
	if u == nil {
		RespondError(w, r, apperr.NewUnauthorized("authentication required"))
		return
	}
	q := r.URL.Query().Get("q")
	email := r.URL.Query().Get("email")
	phone := r.URL.Query().Get("phone")
	list, err := app.ListClients(r.Context(), h.ClientRepo, u.ID, q, email, phone)
	if err != nil {
		RespondError(w, r, apperr.NewInternal("list clients", err))
		return
	}
	out := make([]map[string]interface{}, 0, len(list))
	for i := range list {
		out = append(out, clientToJSON(&list[i]))
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(out)
}

// ListClientNames handles GET /clients/names. Returns []string for sale form dropdown.
func (h *ClientHandlers) ListClientNames(w http.ResponseWriter, r *http.Request) {
	u := UserFromContext(r.Context())
	if u == nil {
		RespondError(w, r, apperr.NewUnauthorized("authentication required"))
		return
	}
	names, err := app.ListClientNames(r.Context(), h.ClientRepo, u.ID)
	if err != nil {
		RespondError(w, r, apperr.NewInternal("list client names", err))
		return
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(names)
}

// GetClient handles GET /clients/:id.
func (h *ClientHandlers) GetClient(w http.ResponseWriter, r *http.Request) {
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
	c, err := app.GetClient(r.Context(), h.ClientRepo, u.ID, id)
	if err != nil {
		if e, ok := err.(*apperr.AppError); ok {
			RespondError(w, r, e)
			return
		}
		RespondError(w, r, apperr.NewInternal("get client", err))
		return
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(clientToJSON(c))
}

// CreateClient handles POST /clients.
func (h *ClientHandlers) CreateClient(w http.ResponseWriter, r *http.Request) {
	u := UserFromContext(r.Context())
	if u == nil {
		RespondError(w, r, apperr.NewUnauthorized("authentication required"))
		return
	}
	var req struct {
		Name    string  `json:"name"`
		Email   *string `json:"email"`
		Phone   *string `json:"phone"`
		Address *string `json:"address"`
		Rut     *string `json:"rut"`
		Notes   *string `json:"notes"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondError(w, r, apperr.NewValidation("invalid body", err))
		return
	}
	c := domain.Client{
		Name:    req.Name,
		Email:   req.Email,
		Phone:   req.Phone,
		Address: req.Address,
		Rut:     req.Rut,
		Notes:   req.Notes,
	}
	created, err := app.CreateClient(r.Context(), h.ClientRepo, u.ID, c)
	if err != nil {
		if e, ok := err.(*apperr.AppError); ok {
			RespondError(w, r, e)
			return
		}
		RespondError(w, r, apperr.NewInternal("create client", err))
		return
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	_ = json.NewEncoder(w).Encode(clientToJSON(created))
}

// UpdateClient handles PUT /clients/:id.
func (h *ClientHandlers) UpdateClient(w http.ResponseWriter, r *http.Request) {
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
	var req struct {
		Name    string  `json:"name"`
		Email   *string `json:"email"`
		Phone   *string `json:"phone"`
		Address *string `json:"address"`
		Rut     *string `json:"rut"`
		Notes   *string `json:"notes"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondError(w, r, apperr.NewValidation("invalid body", err))
		return
	}
	c := domain.Client{
		ID:      id,
		Name:    req.Name,
		Email:   req.Email,
		Phone:   req.Phone,
		Address: req.Address,
		Rut:     req.Rut,
		Notes:   req.Notes,
	}
	if err := app.UpdateClient(r.Context(), h.ClientRepo, u.ID, c); err != nil {
		if e, ok := err.(*apperr.AppError); ok {
			RespondError(w, r, e)
			return
		}
		RespondError(w, r, apperr.NewInternal("update client", err))
		return
	}
	w.WriteHeader(http.StatusOK)
}
