package platform

import (
	"context"
	"crypto/rand"
	"encoding/json"
	"errors"
	"log/slog"
	"net"
	"net/http"
	"runtime/debug"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/redis/go-redis/v9"
)

// Problem is an error that the user may see. The wording comes from PRD 26.
type Problem struct {
	Status  int    `json:"-"`
	Code    string `json:"code"`
	Message string `json:"message"`
}

var (
	Unauthenticated = Problem{401, "unauthenticated", "Please sign in again"}
	Forbidden       = Problem{403, "forbidden", "You do not have permission to access this page"}
	NotFound        = Problem{404, "not_found", "Not found"}
	notAllowed      = Problem{405, "method_not_allowed", "Not found"}
	rateLimited     = Problem{429, "rate_limited", "Too many requests. Please wait a minute and try again"}
	internal        = Problem{500, "internal", "Something went wrong. Please try again"}
)

// ErrNotFound also covers "exists, but belongs to someone else".
var ErrNotFound = errors.New("not found")

func WriteJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(v)
}

func (p Problem) Write(w http.ResponseWriter) { WriteJSON(w, p.Status, p) }

// Fail answers with the problem registered for the database's error code. Anything
// unexpected is logged and hidden from the user.
func Fail(w http.ResponseWriter, r *http.Request, err error, problems map[string]Problem) {
	var pg *pgconn.PgError
	if errors.As(err, &pg) {
		if p, ok := problems[pg.Code]; ok {
			p.Write(w)
			return
		}
	}
	if errors.Is(err, ErrNotFound) {
		NotFound.Write(w)
		return
	}
	slog.Error("request failed", "request_id", RequestID(r.Context()), "err", err)
	internal.Write(w)
}

// NewRouter has what every service shares: the request log, JSON errors and the
// address that the gateway uses to see whether this copy is alive.
func NewRouter() *chi.Mux {
	r := chi.NewRouter()
	r.Use(logRequests)
	r.NotFound(func(w http.ResponseWriter, _ *http.Request) { NotFound.Write(w) })
	r.MethodNotAllowed(func(w http.ResponseWriter, _ *http.Request) { notAllowed.Write(w) })
	r.Get("/healthz", func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(http.StatusNoContent) })
	return r
}

type requestIDKey struct{}

func RequestID(ctx context.Context) string { id, _ := ctx.Value(requestIDKey{}).(string); return id }

// logRequests writes one line per request, except for successful health checks. It
// logs the route pattern and not the address, and never headers or bodies.
func logRequests(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start, id := time.Now(), rand.Text()
		r = r.WithContext(context.WithValue(r.Context(), requestIDKey{}, id))
		w.Header().Set("X-Request-Id", id)
		ww := middleware.NewWrapResponseWriter(w, r.ProtoMajor)
		defer func() {
			if p := recover(); p != nil {
				if p == http.ErrAbortHandler {
					panic(p)
				}
				slog.Error("panic", "request_id", id, "err", p, "stack", string(debug.Stack()))
				if ww.Status() == 0 {
					internal.Write(ww)
				}
			}
			route := chi.RouteContext(r.Context()).RoutePattern()
			status := ww.Status()
			if status == 0 {
				status = http.StatusOK
			}
			if route == "/healthz" && status < 400 {
				return
			}
			if status == http.StatusNotFound && (route == "" || route == "/*") {
				route = "unmatched"
			}
			slog.Info("request", "method", r.Method, "route", route, "status", status,
				"ms", time.Since(start).Milliseconds(), "request_id", id)
		}()
		next.ServeHTTP(ww, r)
	})
}

// ClientAddress is the caller's address as the gateway saw it. The gateway replaces
// any X-Real-Ip that the caller sent, and it is the only way in to a service.
func ClientAddress(r *http.Request) string {
	if ip := r.Header.Get("X-Real-Ip"); ip != "" {
		return ip
	}
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return r.RemoteAddr
	}
	return host
}

// Limits per minute. Reads are counted per address, and many phones on one mobile
// network share an address, so that limit is much higher.
const (
	WritesPerUser   = 30
	ReadsPerAddress = 300
)

// Limit refuses a caller who sent more than max requests in a minute. name keeps the
// counters of different routes apart, and who picks the caller.
func Limit(rdb *redis.Client, name string, max int64, who func(*http.Request) string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if !Allow(r.Context(), rdb, name+":"+who(r), max, time.Minute) {
				w.Header().Set("Retry-After", "60")
				rateLimited.Write(w)
				return
			}
			next.ServeHTTP(w, r)
		})
	}
}

// LimitReads is for public reads, where there is no user to count.
func LimitReads(rdb *redis.Client, name string) func(http.Handler) http.Handler {
	return Limit(rdb, name+":read", ReadsPerAddress, ClientAddress)
}
