package platform

import (
	"context"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"sync"
	"syscall"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"
)

// Service is what every service needs: settings, database, Redis and background jobs.
type Service struct {
	Name  string
	DB    *pgxpool.Pool
	Redis *redis.Client

	ctx  context.Context
	jobs sync.WaitGroup
}

// Context ends when the service is told to stop.
func (s *Service) Context() context.Context { return s.ctx }

// Setting reads a required environment variable and stops the service without it.
func Setting(name string) string {
	v := os.Getenv(name)
	if v == "" {
		slog.Error("startup failed", "missing_setting", name)
		os.Exit(1)
	}
	return v
}

// Run starts a service and blocks until it is told to stop. setup builds the routes
// and registers the background jobs.
func Run(name string, setup func(*Service) (http.Handler, error)) {
	slog.SetDefault(slog.New(slog.NewJSONHandler(os.Stdout, nil)).With("service", name))
	if err := run(name, setup); err != nil {
		slog.Error("service failed", "err", err)
		os.Exit(1)
	}
}

func run(name string, setup func(*Service) (http.Handler, error)) error {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	db, err := OpenDB(ctx, Setting("DATABASE_URL"))
	if err != nil {
		return err
	}
	defer db.Close()
	rdb, err := OpenRedis(Setting("REDIS_URL"))
	if err != nil {
		return err
	}
	defer rdb.Close()

	s := &Service{Name: name, DB: db, Redis: rdb, ctx: ctx}
	h, err := setup(s)
	if err != nil {
		return err
	}

	srv := &http.Server{
		Addr:              ":8080",
		Handler:           h,
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       10 * time.Second,
		WriteTimeout:      30 * time.Second,
		IdleTimeout:       2 * time.Minute, // longer than the gateway's 90 s, so it never reuses a closed connection
	}
	failed := make(chan error, 1)
	go func() { failed <- srv.ListenAndServe() }()
	slog.Info("started")
	select {
	case err := <-failed:
		return err
	case <-ctx.Done():
	}

	// Requests in progress finish first, then the jobs, then the connections close.
	shutdown, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	err = srv.Shutdown(shutdown)
	s.jobs.Wait()
	slog.Info("stopped")
	return err
}

// OpenRedis gives up quickly. Redis is a helper here, so a request must not wait
// long for it when it is down.
func OpenRedis(url string) (*redis.Client, error) {
	opt, err := redis.ParseURL(url)
	if err != nil {
		return nil, err
	}
	opt.DialTimeout = time.Second
	opt.DialerRetries = 1
	opt.MaxRetries = 1
	opt.ContextTimeoutEnabled = true
	return redis.NewClient(opt), nil
}

// Every repeats a job until the service stops. Each copy of the service runs it, so
// the job must be safe to run twice at once.
func (s *Service) Every(d time.Duration, name string, f func(context.Context) error) {
	s.jobs.Go(func() {
		var logged time.Time
		for s.ctx.Err() == nil {
			// Once a minute is enough to see that Redis is down.
			if err := f(s.ctx); err != nil && s.ctx.Err() == nil && time.Since(logged) > time.Minute {
				slog.Error("job failed, will keep trying", "job", name, "err", err)
				logged = time.Now()
			}
			select {
			case <-s.ctx.Done():
			case <-time.After(d):
			}
		}
	})
}

// RelayOutbox publishes the events in <schema>.outbox.
func (s *Service) RelayOutbox(schema string) {
	s.Every(time.Second, "outbox", func(ctx context.Context) error {
		return RelayOutbox(ctx, s.DB, s.Redis, schema)
	})
}

// OnEvents hands every event to h, once per service and at least once each.
func (s *Service) OnEvents(h Handler) {
	host, _ := os.Hostname() // unique per container
	s.Every(time.Second, "events", func(ctx context.Context) error {
		return Consume(ctx, s.Redis, s.Name, host, h)
	})
}
