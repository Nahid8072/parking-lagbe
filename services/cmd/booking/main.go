package main

import (
	"log/slog"
	"net/http"
	"os"
	"time"

	"parkinglagbe/internal/auth"
	"parkinglagbe/internal/booking"
	"parkinglagbe/internal/platform"
)

func main() {
	platform.Run("booking", func(s *platform.Service) (http.Handler, error) {
		hold, err := time.ParseDuration(platform.Setting("PAYMENT_HOLD"))
		if err != nil {
			return nil, err
		}
		authn, err := auth.Middleware(s.Context(), platform.Setting("SUPABASE_URL"), os.Getenv("SUPABASE_JWKS_URL"))
		if err != nil {
			return nil, err
		}
		store := &booking.Store{DB: s.DB, Hold: hold, OnlineOff: os.Getenv("ONLINE_PAYMENT") == ""}
		if store.OnlineOff {
			slog.Warn("drivers can only pay at the garage", "missing_setting", "SSLCZ_STORE_ID or SSLCZ_STORE_PASSWORD")
		}
		s.Every(15*time.Second, "sweep", store.Sweep)
		s.RelayOutbox("booking")
		s.OnEvents(store.OnEvent)
		return booking.Routes(store, authn, s.Redis), nil
	})
}
