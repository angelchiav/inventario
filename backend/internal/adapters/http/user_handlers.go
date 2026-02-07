package http

import (
	"encoding/json"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/inventario/backend/internal/adapters/auth"
	"github.com/inventario/backend/internal/app"
	"github.com/inventario/backend/internal/domain"
	apperr "github.com/inventario/backend/internal/pkg/errors"
	"github.com/inventario/backend/internal/ports"
)

// UserHandlers holds dependencies for user endpoints (admin only).
type UserHandlers struct {
	UserRepo ports.UserRepository
}

// CreateUserRequest is the JSON body for POST /users.
type CreateUserRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
	Role     string `json:"role"`
}

// UpdateUserRequest is the JSON body for PUT /users/:id.
type UpdateUserRequest struct {
	Email    *string `json:"email"`
	Password *string `json:"password"`
	Role     *string `json:"role"`
}

func roleFromString(s string) domain.Role {
	switch s {
	case "admin":
		return domain.RoleAdmin
	case "operador":
		return domain.RoleOperador
	case "lectura":
		return domain.RoleLectura
	}
	return domain.RoleLectura
}

// ListUsers handles GET /users (admin only).
func (h *UserHandlers) ListUsers(w http.ResponseWriter, r *http.Request) {
	list, err := app.ListUsers(r.Context(), h.UserRepo)
	if err != nil {
		if e, ok := err.(*apperr.AppError); ok {
			RespondError(w, r, e)
			return
		}
		RespondError(w, r, apperr.NewInternal("list users", err))
		return
	}
	out := make([]UserResponse, 0, len(list))
	for i := range list {
		out = append(out, UserResponse{
			ID:    list[i].ID.String(),
			Email: list[i].Email,
			Role:  string(list[i].Role),
		})
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(out)
}

// GetUser handles GET /users/:id (admin only).
func (h *UserHandlers) GetUser(w http.ResponseWriter, r *http.Request) {
	id, err := uuid.Parse(chi.URLParam(r, "id"))
	if err != nil {
		RespondError(w, r, apperr.NewValidation("invalid id", err))
		return
	}
	u, err := app.GetUser(r.Context(), h.UserRepo, id)
	if err != nil {
		if e, ok := err.(*apperr.AppError); ok {
			RespondError(w, r, e)
			return
		}
		RespondError(w, r, apperr.NewInternal("get user", err))
		return
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(UserResponse{ID: u.ID.String(), Email: u.Email, Role: string(u.Role)})
}

// CreateUser handles POST /users (admin only).
func (h *UserHandlers) CreateUser(w http.ResponseWriter, r *http.Request) {
	var req CreateUserRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondError(w, r, apperr.NewValidation("invalid body", err))
		return
	}
	hash, err := auth.HashPassword(req.Password)
	if err != nil {
		RespondError(w, r, apperr.NewInternal("hash password", err))
		return
	}
	created, err := app.CreateUser(r.Context(), h.UserRepo, req.Email, hash, roleFromString(req.Role))
	if err != nil {
		if e, ok := err.(*apperr.AppError); ok {
			RespondError(w, r, e)
			return
		}
		RespondError(w, r, apperr.NewInternal("create user", err))
		return
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	_ = json.NewEncoder(w).Encode(UserResponse{ID: created.ID.String(), Email: created.Email, Role: string(created.Role)})
}

// UpdateUser handles PUT /users/:id (admin only).
func (h *UserHandlers) UpdateUser(w http.ResponseWriter, r *http.Request) {
	id, err := uuid.Parse(chi.URLParam(r, "id"))
	if err != nil {
		RespondError(w, r, apperr.NewValidation("invalid id", err))
		return
	}
	var req UpdateUserRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		RespondError(w, r, apperr.NewValidation("invalid body", err))
		return
	}
	var passwordHash *string
	if req.Password != nil && *req.Password != "" {
		hash, err := auth.HashPassword(*req.Password)
		if err != nil {
			RespondError(w, r, apperr.NewInternal("hash password", err))
			return
		}
		passwordHash = &hash
	}
	var role *domain.Role
	if req.Role != nil {
		r := roleFromString(*req.Role)
		role = &r
	}
	err = app.UpdateUser(r.Context(), h.UserRepo, id, req.Email, passwordHash, role)
	if err != nil {
		if e, ok := err.(*apperr.AppError); ok {
			RespondError(w, r, e)
			return
		}
		RespondError(w, r, apperr.NewInternal("update user", err))
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

// DeleteUser handles DELETE /users/:id (admin only).
func (h *UserHandlers) DeleteUser(w http.ResponseWriter, r *http.Request) {
	id, err := uuid.Parse(chi.URLParam(r, "id"))
	if err != nil {
		RespondError(w, r, apperr.NewValidation("invalid id", err))
		return
	}
	err = app.DeleteUser(r.Context(), h.UserRepo, id)
	if err != nil {
		if e, ok := err.(*apperr.AppError); ok {
			RespondError(w, r, e)
			return
		}
		RespondError(w, r, apperr.NewInternal("delete user", err))
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
