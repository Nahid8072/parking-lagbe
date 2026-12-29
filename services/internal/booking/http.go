package booking

import (
	"encoding/json"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/redis/go-redis/v9"

	"parkinglagbe/internal/auth"
	"parkinglagbe/internal/platform"
)

var invalidInput = platform.Problem{Status: 422, Code: "invalid_input", Message: "Check the booking details"}

// What the database refuses, by error code.
var problems = map[string]platform.Problem{
	"PL001": {Status: 409, Code: "not_allowed", Message: "This booking can no longer be changed"},
	"PL002": {Status: 409, Code: "garage_unavailable", Message: "This garage is not taking bookings"},
	"PL003": {Status: 422, Code: "garage_closed", Message: "Garage is closed during selected time"},
	"PL004": {Status: 409, Code: "capacity_unavailable", Message: "No parking is available for this period"},
	"PL007": {Status: 422, Code: "invalid_time", Message: "Start time must be in the future"},
	"PL008": {Status: 403, Code: "forbidden", Message: "This vehicle is not on your account"},
	"23514": {Status: 422, Code: "invalid_time", Message: "End time must be after start time"},
	"22P02": invalidInput,
}

func Routes(s *Store, authn func(http.Handler) http.Handler, rdb *redis.Client) http.Handler {
	r := platform.NewRouter()
	r.Route("/v1/bookings", func(r chi.Router) {
		r.Use(authn, auth.RequireRole("user"))
		write := r.With(platform.Limit(rdb, "booking:write", platform.WritesPerUser, auth.UserID))
		write.Post("/", func(w http.ResponseWriter, r *http.Request) {
			key := r.Header.Get("Idempotency-Key")
			var n NewBooking
			dec := json.NewDecoder(http.MaxBytesReader(w, r.Body, 16<<10))
			if err := dec.Decode(&n); err != nil || key == "" || len(key) > 100 {
				invalidInput.Write(w)
				return
			}
			b, err := s.Create(r.Context(), auth.UserID(r), key, n)
			if err != nil {
				platform.Fail(w, r, err, problems)
				return
			}
			platform.WriteJSON(w, 201, b)
		})
		write.Post("/{id}/cancel", func(w http.ResponseWriter, r *http.Request) {
			if err := s.Cancel(r.Context(), auth.UserID(r), chi.URLParam(r, "id"), "cancelled by customer"); err != nil {
				platform.Fail(w, r, err, problems)
				return
			}
			w.WriteHeader(http.StatusNoContent)
		})
	})
	return r
}
