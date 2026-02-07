package http

import (
	"encoding/json"
	"net/http"

	"github.com/google/uuid"
	"github.com/inventario/backend/internal/app"
	"github.com/inventario/backend/internal/domain"
	apperr "github.com/inventario/backend/internal/pkg/errors"
	"github.com/inventario/backend/internal/ports"
)

// StockHandlers holds dependencies for stock movement endpoints.
type StockHandlers struct {
	ProductRepo ports.ProductRepository
	StockRepo   ports.StockRepository
}

// CreateStockMovementRequest is the JSON body for POST /stock/movements (manual adjustment).
type CreateStockMovementRequest struct {
	ProductID uuid.UUID `json:"product_id"`
	Quantity  float64  `json:"quantity"`
	Type      string   `json:"type"` // "adjustment" or "return"
}

// CreateStockMovement handles POST /stock/movements for manual adjustments.
func (h *StockHandlers) CreateStockMovement(w http.ResponseWriter, r *http.Request) {
	var req CreateStockMovementRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondError(w, r, apperr.NewValidation("invalid body", err))
		return
	}
	var movementType domain.MovementType
	switch req.Type {
	case "adjustment":
		movementType = domain.MovementAdjustment
	case "return":
		movementType = domain.MovementReturn
	default:
		RespondError(w, r, apperr.NewValidation("type must be adjustment or return", nil))
		return
	}
	u := UserFromContext(r.Context())
	if u == nil {
		RespondError(w, r, apperr.NewUnauthorized("authentication required"))
		return
	}
	err := app.CreateStockAdjustment(r.Context(), h.ProductRepo, h.StockRepo, u.ID, req.ProductID, req.Quantity, movementType)
	if err != nil {
		if e, ok := err.(*apperr.AppError); ok {
			RespondError(w, r, e)
			return
		}
		RespondError(w, r, apperr.NewInternal("create stock movement", err))
		return
	}
	w.WriteHeader(http.StatusCreated)
}
