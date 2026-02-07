package http

import (
	"encoding/json"
	"net/http"
)

// HealthHandler responds with service health status.
// Used for load balancers and readiness probes.
// GET /health returns {"status":"ok"}.
func HealthHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(map[string]string{"status": "ok"})
}
