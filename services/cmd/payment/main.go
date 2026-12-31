package main

import (
	"log/slog"
	"net/http"
	"os"
	"strings"
	"time"

	"parkinglagbe/internal/auth"
	"parkinglagbe/internal/payment"
	"parkinglagbe/internal/platform"
)

func main() {
	platform.Run("payment", func(s *platform.Service) (http.Handler, error) {
		authn, err := auth.Middleware(s.Context(), platform.Setting("SUPABASE_URL"), os.Getenv("SUPABASE_JWKS_URL"))
		if err != nil {
			return nil, err
		}
		service := &payment.Service{
			DB:      s.DB,
			Gateway: payment.NewSSLCommerz(platform.Setting("SSLCZ_BASE_URL"), os.Getenv("SSLCZ_STORE_ID"), os.Getenv("SSLCZ_STORE_PASSWORD")),
			API:     strings.TrimRight(platform.Setting("API_URL"), "/"),
			Web:     strings.TrimRight(platform.Setting("WEB_URL"), "/"),
		}
		if !service.Gateway.Ready() {
			slog.Warn("nobody can pay", "missing_setting", "SSLCZ_STORE_ID or SSLCZ_STORE_PASSWORD")
		}
		s.Every(time.Minute, "missed notices", service.CatchUp)
		s.Every(10*time.Second, "refunds", service.Refund)
		s.RelayOutbox("payment")
		s.OnEvents(service.OnEvent)
		return payment.Routes(service, authn, s.Redis), nil
	})
}
