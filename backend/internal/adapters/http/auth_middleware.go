package http

import (
	"net/http"
	"strings"

	"github.com/inventario/backend/internal/adapters/auth"
	"github.com/inventario/backend/internal/domain"
	"github.com/inventario/backend/internal/pkg/errors"
	"github.com/inventario/backend/internal/ports"
)

// AuthMiddleware validates JWT and sets the user in context. Optional: if no token, continues without user.
func AuthMiddleware(jwt *auth.Issuer, userRepo ports.UserRepository) func(next http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			ctx := r.Context()
			token := extractBearerToken(r)
			if token == "" {
				next.ServeHTTP(w, r)
				return
			}
			claims, err := jwt.Validate(token)
			if err != nil {
				next.ServeHTTP(w, r)
				return
			}
			user, err := userRepo.GetByID(ctx, claims.UserID)
			if err != nil || user == nil {
				next.ServeHTTP(w, r)
				return
			}
			ctx = WithUser(ctx, user)
			next.ServeHTTP(w, r.WithContext(ctx))
		})
	}
}

// RequireAuth returns 401 if no user in context.
func RequireAuth(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if UserFromContext(r.Context()) == nil {
			RespondError(w, r, errors.NewUnauthorized("authentication required"))
			return
		}
		next.ServeHTTP(w, r)
	})
}

// RequireRoleWrite returns 403 if user cannot write (operador or admin).
func RequireRoleWrite(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		u := UserFromContext(r.Context())
		if u == nil || !u.CanWrite() {
			RespondError(w, r, errors.NewForbidden("write access required"))
			return
		}
		next.ServeHTTP(w, r)
	})
}

// RequireRoleAdmin returns 403 if user is not admin.
func RequireRoleAdmin(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		u := UserFromContext(r.Context())
		if u == nil || !u.IsAdmin() {
			RespondError(w, r, errors.NewForbidden("admin access required"))
			return
		}
		next.ServeHTTP(w, r)
	})
}

func extractBearerToken(r *http.Request) string {
	h := r.Header.Get("Authorization")
	if !strings.HasPrefix(h, "Bearer ") {
		return ""
	}
	return strings.TrimSpace(h[7:])
}

// LoginRequest is the JSON body for POST /login.
type LoginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

// LoginResponse is the JSON response with token and user info.
type LoginResponse struct {
	Token string       `json:"token"`
	User  UserResponse `json:"user"`
}

// UserResponse is the public user info (no password).
type UserResponse struct {
	ID    string `json:"id"`
	Email string `json:"email"`
	Role  string `json:"role"`
}

func domainUserToResponse(u *domain.User) UserResponse {
	return UserResponse{
		ID:    u.ID.String(),
		Email: u.Email,
		Role:  string(u.Role),
	}
}
