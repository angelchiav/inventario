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

// ExpenseHandlers holds dependencies for expense endpoints.
type ExpenseHandlers struct {
	ExpenseRepo ports.ExpenseRepository
}

func expenseToJSON(e *domain.Expense) map[string]interface{} {
	m := map[string]interface{}{
		"id":     e.ID.String(),
		"type":   e.Type,
		"amount": e.Amount,
		"period": e.Period.Format("2006-01-02"),
		"created_at": e.CreatedAt,
	}
	if e.Description != nil {
		m["description"] = *e.Description
	}
	return m
}

// ListExpenses handles GET /expenses. Query: from, to (date), type.
func (h *ExpenseHandlers) ListExpenses(w http.ResponseWriter, r *http.Request) {
	var from, to *time.Time
	var typeFilter *domain.ExpenseType
	if v := r.URL.Query().Get("from"); v != "" {
		t, err := time.Parse("2006-01-02", v)
		if err == nil {
			from = &t
		}
	}
	if v := r.URL.Query().Get("to"); v != "" {
		t, err := time.Parse("2006-01-02", v)
		if err == nil {
			to = &t
		}
	}
	if v := r.URL.Query().Get("type"); v != "" {
		t := domain.ExpenseType(v)
		typeFilter = &t
	}
	u := UserFromContext(r.Context())
	if u == nil {
		RespondError(w, r, apperr.NewUnauthorized("authentication required"))
		return
	}
	list, err := app.ListExpenses(r.Context(), h.ExpenseRepo, u.ID, from, to, typeFilter)
	if err != nil {
		if e, ok := err.(*apperr.AppError); ok {
			RespondError(w, r, e)
			return
		}
		RespondError(w, r, apperr.NewInternal("list expenses", err))
		return
	}
	out := make([]map[string]interface{}, 0, len(list))
	for i := range list {
		out = append(out, expenseToJSON(&list[i]))
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(out)
}

// GetExpense handles GET /expenses/:id.
func (h *ExpenseHandlers) GetExpense(w http.ResponseWriter, r *http.Request) {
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
	e, err := app.GetExpense(r.Context(), h.ExpenseRepo, u.ID, id)
	if err != nil {
		if e2, ok := err.(*apperr.AppError); ok {
			RespondError(w, r, e2)
			return
		}
		RespondError(w, r, apperr.NewInternal("get expense", err))
		return
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(expenseToJSON(e))
}

// CreateExpense handles POST /expenses.
func (h *ExpenseHandlers) CreateExpense(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Type        string   `json:"type"`
		Amount      float64  `json:"amount"`
		Description *string  `json:"description"`
		Period      string   `json:"period"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondError(w, r, apperr.NewValidation("invalid body", err))
		return
	}
	period, err := time.Parse("2006-01-02", req.Period)
	if err != nil {
		RespondError(w, r, apperr.NewValidation("period must be YYYY-MM-DD", err))
		return
	}
	e := domain.Expense{
		Type:        domain.ExpenseType(req.Type),
		Amount:      req.Amount,
		Description: req.Description,
		Period:      period,
	}
	u := UserFromContext(r.Context())
	if u == nil {
		RespondError(w, r, apperr.NewUnauthorized("authentication required"))
		return
	}
	created, err := app.CreateExpense(r.Context(), h.ExpenseRepo, u.ID, e)
	if err != nil {
		if e2, ok := err.(*apperr.AppError); ok {
			RespondError(w, r, e2)
			return
		}
		RespondError(w, r, apperr.NewInternal("create expense", err))
		return
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	_ = json.NewEncoder(w).Encode(expenseToJSON(created))
}

// UpdateExpense handles PUT /expenses/:id.
func (h *ExpenseHandlers) UpdateExpense(w http.ResponseWriter, r *http.Request) {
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
		Type        string  `json:"type"`
		Amount      float64 `json:"amount"`
		Description *string `json:"description"`
		Period      string  `json:"period"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondError(w, r, apperr.NewValidation("invalid body", err))
		return
	}
	period, err := time.Parse("2006-01-02", req.Period)
	if err != nil {
		RespondError(w, r, apperr.NewValidation("period must be YYYY-MM-DD", err))
		return
	}
	e := domain.Expense{
		ID:          id,
		Type:        domain.ExpenseType(req.Type),
		Amount:      req.Amount,
		Description: req.Description,
		Period:      period,
	}
	err = app.UpdateExpense(r.Context(), h.ExpenseRepo, u.ID, e)
	if err != nil {
		if e2, ok := err.(*apperr.AppError); ok {
			RespondError(w, r, e2)
			return
		}
		RespondError(w, r, apperr.NewInternal("update expense", err))
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

// DeleteExpense handles DELETE /expenses/:id.
func (h *ExpenseHandlers) DeleteExpense(w http.ResponseWriter, r *http.Request) {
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
	err = app.DeleteExpense(r.Context(), h.ExpenseRepo, u.ID, id)
	if err != nil {
		if e2, ok := err.(*apperr.AppError); ok {
			RespondError(w, r, e2)
			return
		}
		RespondError(w, r, apperr.NewInternal("delete expense", err))
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
