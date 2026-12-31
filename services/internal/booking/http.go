package booking

import (
	"encoding/json"
	"errors"
	"maps"
	"net/http"
	"slices"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/redis/go-redis/v9"

	"parkinglagbe/internal/auth"
	"parkinglagbe/internal/platform"
)

var (
	invalidInput = platform.Problem{Status: 422, Code: "invalid_input", Message: "Check the booking details"}
	garageGone   = platform.Problem{Status: 409, Code: "garage_unavailable", Message: "This garage is not taking bookings"}
	tooLate      = platform.Problem{Status: 409, Code: "not_cancellable", Message: "This booking can no longer be cancelled"}
	keyReused    = platform.Problem{Status: 422, Code: "key_reused", Message: "Check the booking details and try again"}
)

// What the database refuses, by error code.
var problems = map[string]platform.Problem{
	"PL001": {Status: 409, Code: "not_allowed", Message: "This booking can no longer be changed"},
	"PL002": garageGone,
	"PL003": {Status: 422, Code: "garage_closed", Message: "Garage is closed during selected time"},
	"PL004": {Status: 409, Code: "capacity_unavailable", Message: "No parking is available for this period"},
	"PL007": {Status: 422, Code: "invalid_time", Message: "Start time must be in the future"},
	"PL008": {Status: 403, Code: "forbidden", Message: "This vehicle is not on your account"},
	"PL009": {Status: 422, Code: "wrong_vehicle", Message: "This garage is not for this kind of vehicle"},
	"23514": {Status: 422, Code: "invalid_time", Message: "End time must be after start time"},
	"22P02": invalidInput,
}

// The same, where the ID of a booking is in the address.
var problemsOfOne = func() map[string]platform.Problem {
	m := maps.Clone(problems)
	m["22P02"] = platform.NotFound
	return m
}()

var statuses = []string{"", "pending_payment", "confirmed", "in_progress", "completed", "cancelled", "expired"}

func answer(w http.ResponseWriter, r *http.Request, v any, err error) {
	if err != nil {
		platform.Fail(w, r, err, problems)
		return
	}
	platform.WriteJSON(w, 200, v)
}

func Routes(s *Store, authn func(http.Handler) http.Handler, rdb *redis.Client) http.Handler {
	r := platform.NewRouter()
	r.Route("/v1/bookings", func(r chi.Router) {
		r.Use(authn, auth.RequireRole("user"))
		r.Get("/", func(w http.ResponseWriter, r *http.Request) {
			q := r.URL.Query()
			if !slices.Contains(statuses, q.Get("status")) {
				invalidInput.Write(w)
				return
			}
			p, err := s.Mine(r.Context(), auth.UserID(r), q.Get("status"), q.Get("after"))
			answer(w, r, p, err)
		})
		r.Get("/quote", func(w http.ResponseWriter, r *http.Request) {
			p, bad := platform.ReadPeriod(r.URL.Query(), time.Now())
			if bad != nil {
				bad.Write(w)
				return
			}
			q, err := s.Quote(r.Context(), r.URL.Query().Get("garage_id"), p)
			if errors.Is(err, ErrNotFound) || Code(err) == "22P02" { // the garage does not exist, or is not even an ID
				garageGone.Write(w)
				return
			}
			answer(w, r, q, err)
		})
		r.Get("/{id}", func(w http.ResponseWriter, r *http.Request) {
			b, err := s.One(r.Context(), auth.UserID(r), chi.URLParam(r, "id"))
			if err != nil {
				platform.Fail(w, r, err, problemsOfOne)
				return
			}
			platform.WriteJSON(w, 200, b)
		})

		write := r.With(platform.Limit(rdb, "booking:write", platform.WritesPerUser, auth.UserID))
		write.Post("/", func(w http.ResponseWriter, r *http.Request) {
			key := r.Header.Get("Idempotency-Key")
			var n NewBooking
			dec := json.NewDecoder(http.MaxBytesReader(w, r.Body, 16<<10))
			if err := dec.Decode(&n); err != nil || key == "" || len(key) > 100 {
				invalidInput.Write(w)
				return
			}
			if bad := platform.TooFarAhead(n.Start, time.Now()); bad != nil {
				bad.Write(w)
				return
			}
			b, err := s.Create(r.Context(), auth.UserID(r), key, n)
			switch {
			case errors.Is(err, ErrNotFound): // the garage
				garageGone.Write(w)
			case errors.Is(err, ErrKeyReused):
				keyReused.Write(w)
			case err != nil:
				platform.Fail(w, r, err, problems)
			default:
				platform.WriteJSON(w, 201, b)
			}
		})
		write.Post("/{id}/cancel", func(w http.ResponseWriter, r *http.Request) {
			err := s.Cancel(r.Context(), auth.UserID(r), chi.URLParam(r, "id"), "cancelled by customer")
			switch {
			case errors.Is(err, ErrTooLate):
				tooLate.Write(w)
			case err != nil:
				platform.Fail(w, r, err, problemsOfOne)
			default:
				w.WriteHeader(http.StatusNoContent)
			}
		})
	})

	r.With(authn, auth.RequireRole("owner")).Get("/v1/owner/bookings", func(w http.ResponseWriter, r *http.Request) {
		q := r.URL.Query()
		if _, known := ownerLists[q.Get("list")]; !known {
			invalidInput.Write(w)
			return
		}
		p, err := s.ForOwner(r.Context(), auth.UserID(r), q.Get("list"), q.Get("garage_id"), q.Get("after"))
		answer(w, r, p, err)
	})
	return r
}
