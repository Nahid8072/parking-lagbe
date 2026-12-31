package main

import (
	"net/http"
	"os"

	"parkinglagbe/internal/auth"
	"parkinglagbe/internal/garage"
	"parkinglagbe/internal/platform"
)

func main() {
	platform.Run("garage", func(s *platform.Service) (http.Handler, error) {
		authn, err := auth.Middleware(s.Context(), platform.Setting("SUPABASE_URL"), os.Getenv("SUPABASE_JWKS_URL"))
		if err != nil {
			return nil, err
		}
		// Without the key everything works except the search for addresses.
		google := garage.Google{Key: os.Getenv("GOOGLE_MAPS_SERVER_KEY")}
		return garage.Routes(&garage.Store{DB: s.DB, OnlineOff: os.Getenv("ONLINE_PAYMENT") == ""}, authn, s.Redis, google), nil
	})
}
