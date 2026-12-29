package main

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/redis/go-redis/v9"

	"parkinglagbe/internal/auth"
	"parkinglagbe/internal/booking"
	"parkinglagbe/internal/platform"
)

func must[T any](v T, err error) T {
	if err != nil {
		slog.Error("startup failed", "err", err)
		os.Exit(1)
	}
	return v
}

func every(ctx context.Context, d time.Duration, name string, f func(context.Context) error) {
	for ctx.Err() == nil {
		if err := f(ctx); err != nil && ctx.Err() == nil {
			slog.Error("job failed", "job", name, "err", err)
		}
		select {
		case <-ctx.Done():
		case <-time.After(d):
		}
	}
}

func main() {
	slog.SetDefault(slog.New(slog.NewJSONHandler(os.Stdout, nil)))
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	db := must(platform.OpenDB(ctx, os.Getenv("DATABASE_URL")))
	defer db.Close()
	rdb := redis.NewClient(must(redis.ParseURL(os.Getenv("REDIS_URL"))))
	authn := must(auth.Middleware(ctx, os.Getenv("SUPABASE_URL"), os.Getenv("SUPABASE_JWKS_URL")))
	store := &booking.Store{DB: db, Hold: must(time.ParseDuration(os.Getenv("PAYMENT_HOLD")))}

	host, _ := os.Hostname()
	go every(ctx, 15*time.Second, "sweep", store.Sweep)
	go every(ctx, time.Second, "outbox", func(ctx context.Context) error {
		return platform.RelayOutbox(ctx, db, rdb, "booking")
	})
	go every(ctx, time.Second, "events", func(ctx context.Context) error {
		return platform.Consume(ctx, rdb, "booking", host, store.OnEvent)
	})

	srv := &http.Server{Addr: ":8080", Handler: booking.Routes(store, authn), ReadHeaderTimeout: 5 * time.Second}
	go func() {
		<-ctx.Done()
		shutdown, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		srv.Shutdown(shutdown)
	}()
	if err := srv.ListenAndServe(); !errors.Is(err, http.ErrServerClosed) {
		slog.Error("server stopped", "err", err)
		os.Exit(1)
	}
}
