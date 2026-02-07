package http

import (
	"encoding/json"
	"net/http"

	"github.com/inventario/backend/internal/adapters/auth"
	"github.com/inventario/backend/internal/app"
	"github.com/inventario/backend/internal/domain"
	apperr "github.com/inventario/backend/internal/pkg/errors"
	"github.com/inventario/backend/internal/ports"
	"github.com/rs/zerolog/log"
)

// RegisterHandler handles POST /register: creates a new user (role operador) and returns JWT and user info.
func RegisterHandler(userRepo ports.UserRepository, issuer *auth.Issuer) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var req LoginRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			log.Error().Err(err).Msg("register: failed to decode request body")
			RespondError(w, r, apperr.NewValidation("invalid body", err))
			return
		}
		if req.Email == "" || req.Password == "" {
			RespondError(w, r, apperr.NewValidation("email and password required", nil))
			return
		}
		hash, err := auth.HashPassword(req.Password)
		if err != nil {
			log.Error().Err(err).Msg("register: failed to hash password")
			RespondError(w, r, apperr.NewInternal("registration failed", err))
			return
		}
		user, err := app.CreateUser(r.Context(), userRepo, req.Email, hash, domain.RoleOperador)
		if err != nil {
			if e, ok := err.(*apperr.AppError); ok {
				RespondError(w, r, e)
				return
			}
			log.Error().Err(err).Str("email", req.Email).Msg("register: create user failed")
			RespondError(w, r, apperr.NewInternal("registration failed", err))
			return
		}
		token, err := issuer.Issue(user)
		if err != nil {
			log.Error().Err(err).Str("email", req.Email).Msg("register: failed to issue token")
			RespondError(w, r, apperr.NewInternal("registration failed", err))
			return
		}
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusCreated)
		resp := LoginResponse{
			Token: token,
			User:  domainUserToResponse(user),
		}
		if err := json.NewEncoder(w).Encode(resp); err != nil {
			log.Error().Err(err).Msg("register: failed to encode response")
			return
		}
		log.Info().Str("email", req.Email).Msg("register: successful")
	}
}

// LoginHandler handles POST /login: validates credentials and returns JWT and user info.
func LoginHandler(userRepo ports.UserRepository, issuer *auth.Issuer) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var req LoginRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			log.Error().Err(err).Msg("login: failed to decode request body")
			RespondError(w, r, apperr.NewValidation("invalid body", err))
			return
		}
		if req.Email == "" || req.Password == "" {
			RespondError(w, r, apperr.NewValidation("email and password required", nil))
			return
		}
		user, err := userRepo.GetByEmail(r.Context(), req.Email)
		if err != nil {
			log.Error().Err(err).Str("email", req.Email).Msg("login: failed to get user by email")
			RespondError(w, r, apperr.NewInternal("login failed", err))
			return
		}
		if user == nil {
			log.Warn().Str("email", req.Email).Msg("login: user not found")
			RespondError(w, r, apperr.NewUnauthorized("invalid credentials"))
			return
		}
		if !auth.CheckPassword(user.PasswordHash, req.Password) {
			log.Warn().Str("email", req.Email).Msg("login: invalid password")
			RespondError(w, r, apperr.NewUnauthorized("invalid credentials"))
			return
		}
		token, err := issuer.Issue(user)
		if err != nil {
			log.Error().Err(err).Str("email", req.Email).Msg("login: failed to issue token")
			RespondError(w, r, apperr.NewInternal("token failed", err))
			return
		}
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusOK)
		resp := LoginResponse{
			Token: token,
			User:  domainUserToResponse(user),
		}
		if err := json.NewEncoder(w).Encode(resp); err != nil {
			log.Error().Err(err).Msg("login: failed to encode response")
			// If encoding fails, we can't write another response
			return
		}
		log.Info().Str("email", req.Email).Msg("login: successful")
	}
}

// MeHandler handles GET /me: returns the authenticated user from context.
func MeHandler(w http.ResponseWriter, r *http.Request) {
	user := UserFromContext(r.Context())
	if user == nil {
		RespondError(w, r, apperr.NewUnauthorized("authentication required"))
		return
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(domainUserToResponse(user))
}
