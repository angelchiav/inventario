package http

import (
	"context"

	"github.com/inventario/backend/internal/domain"
	"github.com/rs/zerolog"
)

type contextKey string

const (
	userContextKey   contextKey = "user"
	loggerContextKey contextKey = "logger"
)

// UserFromContext returns the authenticated user from the request context, or nil.
func UserFromContext(ctx context.Context) *domain.User {
	if v := ctx.Value(userContextKey); v != nil {
		if u, ok := v.(*domain.User); ok {
			return u
		}
	}
	return nil
}

// WithUser returns a new context that includes the given user.
func WithUser(ctx context.Context, user *domain.User) context.Context {
	return context.WithValue(ctx, userContextKey, user)
}

// LoggerFromContext returns the request-scoped logger, or a no-op logger if not set.
func LoggerFromContext(ctx context.Context) zerolog.Logger {
	if v := ctx.Value(loggerContextKey); v != nil {
		if l, ok := v.(zerolog.Logger); ok {
			return l
		}
	}
	return zerolog.Nop()
}

// WithLogger returns a new context that includes the given logger.
func WithLogger(ctx context.Context, log zerolog.Logger) context.Context {
	return context.WithValue(ctx, loggerContextKey, log)
}
