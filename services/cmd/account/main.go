package main

import (
	"net/http"
	"os"

	"parkinglagbe/internal/account"
	"parkinglagbe/internal/auth"
	"parkinglagbe/internal/platform"
)

func main() {
	platform.Run("account", func(s *platform.Service) (http.Handler, error) {
		authn, err := auth.Middleware(s.Context(), platform.Setting("SUPABASE_URL"), os.Getenv("SUPABASE_JWKS_URL"))
		if err != nil {
			return nil, err
		}
		return account.Routes(&account.Store{DB: s.DB}, authn, s.Redis), nil
	})
}
