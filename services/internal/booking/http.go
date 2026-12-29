package booking

import (
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"

	"github.com/go-chi/chi/v5"

	"parkinglagbe/internal/auth"
)

var problems = map[string]struct {
	status        int
	code, message string
}{
	"PL001": {409, "not_allowed", "This booking can no longer be changed"},
	"PL002": {409, "garage_unavailable", "This garage is not taking bookings"},
	"PL003": {422, "garage_closed", "Garage is closed during selected time"},
	"PL004": {409, "capacity_unavailable", "No parking is available for this period"},
	"PL007": {422, "invalid_time", "Start time must be in the future"},
	"PL008": {403, "forbidden", "This vehicle is not on your account"},
	"23514": {422, "invalid_time", "End time must be after start time"},
	"22P02": {422, "invalid_input", "Check the booking details"},
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(v)
}

func fail(w http.ResponseWriter, err error) {
	if errors.Is(err, ErrNotFound) {
		writeJSON(w, 404, map[string]string{"code": "not_found", "message": "Not found"})
		return
	}
	if p, ok := problems[Code(err)]; ok {
		writeJSON(w, p.status, map[string]string{"code": p.code, "message": p.message})
		return
	}
	slog.Error("booking request failed", "err", err)
	writeJSON(w, 500, map[string]string{"code": "internal", "message": "Something went wrong. Please try again"})
}

func Routes(s *Store, authn func(http.Handler) http.Handler) http.Handler {
	r := chi.NewRouter()
	r.Get("/healthz", func(w http.ResponseWriter, r *http.Request) { w.WriteHeader(http.StatusNoContent) })
	r.Route("/v1/bookings", func(r chi.Router) {
		r.Use(authn, auth.RequireRole("user"))
		r.Post("/", func(w http.ResponseWriter, r *http.Request) {
			key := r.Header.Get("Idempotency-Key")
			var n NewBooking
			dec := json.NewDecoder(http.MaxBytesReader(w, r.Body, 16<<10))
			if err := dec.Decode(&n); err != nil || key == "" || len(key) > 100 {
				writeJSON(w, 422, map[string]string{"code": "invalid_input", "message": "Check the booking details"})
				return
			}
			b, err := s.Create(r.Context(), auth.From(r.Context()).ID, key, n)
			if err != nil {
				fail(w, err)
				return
			}
			writeJSON(w, 201, b)
		})
		r.Post("/{id}/cancel", func(w http.ResponseWriter, r *http.Request) {
			if err := s.Cancel(r.Context(), auth.From(r.Context()).ID, chi.URLParam(r, "id"), "cancelled by customer"); err != nil {
				fail(w, err)
				return
			}
			w.WriteHeader(http.StatusNoContent)
		})
	})
	return r
}
