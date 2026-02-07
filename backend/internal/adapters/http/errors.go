package http

import (
	"encoding/json"
	"net/http"

	apperr "github.com/inventario/backend/internal/pkg/errors"
)

// RespondError writes a JSON error response and logs the error when r is provided.
func RespondError(w http.ResponseWriter, r *http.Request, err *apperr.AppError) {
	if err == nil {
		return
	}
	if r != nil {
		log := LoggerFromContext(r.Context())
		log.Warn().
			Str("code", string(err.Code)).
			Str("message", err.Message).
			Msg("api error")
	}
	body := map[string]string{"code": string(err.Code), "message": err.Message}
	status := http.StatusInternalServerError
	switch err.Code {
	case apperr.CodeValidation:
		status = http.StatusBadRequest
	case apperr.CodeNotFound:
		status = http.StatusNotFound
	case apperr.CodeConflict:
		status = http.StatusConflict
	case apperr.CodeUnauthorized:
		status = http.StatusUnauthorized
	case apperr.CodeForbidden:
		status = http.StatusForbidden
	case apperr.CodeInternal:
		status = http.StatusInternalServerError
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	if err := json.NewEncoder(w).Encode(body); err != nil {
		return
	}
}
