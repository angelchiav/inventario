package http

import (
	"net/http"
	"os"
	"strconv"
	"time"

	"github.com/go-chi/chi/v5/middleware"
	"github.com/rs/zerolog"
)

// CORS middleware handles Cross-Origin Resource Sharing headers and OPTIONS preflight requests.
func CORS() func(next http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			origin := r.Header.Get("Origin")
			allowedOrigin := os.Getenv("CORS_ORIGIN")
			if allowedOrigin == "" {
				allowedOrigin = "http://localhost:3000" // Default for development
			}

			// Allow requests from the configured origin
			if origin == allowedOrigin || allowedOrigin == "*" {
				w.Header().Set("Access-Control-Allow-Origin", origin)
			}

			w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
			w.Header().Set("Access-Control-Allow-Headers", "Accept, Authorization, Content-Type, X-CSRF-Token")
			w.Header().Set("Access-Control-Allow-Credentials", "true")
			w.Header().Set("Access-Control-Max-Age", "3600")

			// Handle preflight OPTIONS request
			if r.Method == "OPTIONS" {
				w.WriteHeader(http.StatusNoContent)
				return
			}

			next.ServeHTTP(w, r)
		})
	}
}

// LoggerContext returns a middleware that puts a request-scoped logger (with request_id, path, method) in context.
// Must run after middleware.RequestID.
func LoggerContext(log zerolog.Logger) func(next http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			reqID := middleware.GetReqID(r.Context())
			if reqID == "" {
				reqID = strconv.FormatUint(middleware.NextRequestID(), 10)
			}
			reqLog := log.With().
				Str("request_id", reqID).
				Str("method", r.Method).
				Str("path", r.URL.Path).
				Logger()
			ctx := WithLogger(r.Context(), reqLog)
			next.ServeHTTP(w, r.WithContext(ctx))
		})
	}
}

// RequestLogger returns a middleware that logs each request (method, path, status, duration, bytes).
// Logs at Error for 5xx, Warn for 4xx, Info for 2xx/3xx.
func RequestLogger(log zerolog.Logger) func(next http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			start := time.Now()
			ww := middleware.NewWrapResponseWriter(w, r.ProtoMajor)
			next.ServeHTTP(ww, r)

			reqID := middleware.GetReqID(r.Context())
			if reqID == "" {
				reqID = strconv.FormatUint(middleware.NextRequestID(), 10)
			}
			status := ww.Status()
			ev := log.WithLevel(statusLevel(status)).
				Str("request_id", reqID).
				Str("method", r.Method).
				Str("path", r.URL.Path).
				Int("status", status).
				Int("bytes", ww.BytesWritten()).
				Dur("duration_ms", time.Since(start))
			if u := UserFromContext(r.Context()); u != nil {
				ev = ev.Str("user_id", u.ID.String())
			}
			ev.Msg("request")
		})
	}
}

func statusLevel(status int) zerolog.Level {
	if status >= 500 {
		return zerolog.ErrorLevel
	}
	if status >= 400 {
		return zerolog.WarnLevel
	}
	return zerolog.InfoLevel
}
