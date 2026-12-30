package garage

import (
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/redis/go-redis/v9"

	"parkinglagbe/internal/auth"
	"parkinglagbe/internal/platform"
)

const badAmenity = "Choose the amenities from the list"

// What the database refuses, by error code.
var problems = map[string]platform.Problem{
	"PL005": {Status: 409, Code: "capacity_in_use", Message: "Your bookings need more spaces than this. Enter a higher number"},
	"23514": *platform.Invalid(badHours), // check() has already covered every other rule of the table
	"23503": *platform.Invalid(badAmenity),
	"22P02": platform.NotFound, // the ID in the address is not an ID
}

func answer(w http.ResponseWriter, r *http.Request, status int, v any, err error) {
	if err != nil {
		platform.Fail(w, r, err, problems)
		return
	}
	platform.WriteJSON(w, status, v)
}

func Routes(s *Store, authn func(http.Handler) http.Handler, rdb *redis.Client) http.Handler {
	r := platform.NewRouter()

	r.With(platform.LimitReads(rdb, "garage")).Get("/v1/amenities", func(w http.ResponseWriter, r *http.Request) {
		a, err := s.Amenities(r.Context())
		if err == nil {
			w.Header().Set("Cache-Control", "public, max-age=3600")
		}
		answer(w, r, 200, a, err)
	})

	// The owner's own garages. What customers see of a garage gets its own address.
	r.Route("/v1/owner/garages", func(r chi.Router) {
		r.Use(authn, auth.RequireRole("owner"))
		r.Get("/", func(w http.ResponseWriter, r *http.Request) {
			g, err := s.Mine(r.Context(), auth.UserID(r))
			answer(w, r, 200, g, err)
		})
		r.Get("/{id}", func(w http.ResponseWriter, r *http.Request) {
			g, err := s.One(r.Context(), auth.UserID(r), chi.URLParam(r, "id"))
			answer(w, r, 200, g, err)
		})
		write := r.With(platform.Limit(rdb, "garage:write", platform.WritesPerUser, auth.UserID))
		write.Post("/", func(w http.ResponseWriter, r *http.Request) {
			if c, ok := read(w, r, true); ok {
				g, err := s.Create(r.Context(), auth.UserID(r), c)
				answer(w, r, 201, g, err)
			}
		})
		write.Patch("/{id}", func(w http.ResponseWriter, r *http.Request) {
			if c, ok := read(w, r, false); ok {
				g, err := s.Change(r.Context(), auth.UserID(r), chi.URLParam(r, "id"), c)
				answer(w, r, 200, g, err)
			}
		})
		// A garage is never removed, because bookings refer to it. It closes.
		write.Delete("/{id}", func(w http.ResponseWriter, r *http.Request) {
			closed := false
			if _, err := s.Change(r.Context(), auth.UserID(r), chi.URLParam(r, "id"), Change{IsActive: &closed}); err != nil {
				platform.Fail(w, r, err, problems)
				return
			}
			w.WriteHeader(http.StatusNoContent)
		})
	})
	return r
}

func read(w http.ResponseWriter, r *http.Request, isNew bool) (c Change, ok bool) {
	if !platform.ReadJSON(w, r, &c) {
		return c, false
	}
	if p := c.check(isNew, auth.UserID(r)); p != nil {
		p.Write(w)
		return c, false
	}
	return c, true
}
