package tests

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/redis/go-redis/v9"

	"parkinglagbe/internal/platform"
)

func TestErrorsAndRequestLog(t *testing.T) {
	var log bytes.Buffer
	old := slog.Default()
	slog.SetDefault(slog.New(slog.NewJSONHandler(&log, nil)))
	defer slog.SetDefault(old)

	r := platform.NewRouter()
	r.Post("/v1/things/{id}", func(w http.ResponseWriter, r *http.Request) {
		switch chi.URLParam(r, "id") {
		case "panic":
			panic("boom")
		case "known":
			platform.Fail(w, r, &pgconn.PgError{Code: "X1"}, map[string]platform.Problem{"X1": {Status: 409, Code: "known", Message: "m"}})
		case "missing":
			platform.Fail(w, r, platform.ErrNotFound, nil)
		default:
			platform.Fail(w, r, errors.New("the database password is wrong"), nil)
		}
	})
	for _, c := range []struct {
		method, path string
		status       int
		code, route  string
	}{
		{"POST", "/v1/things/known", 409, "known", "/v1/things/{id}"},
		{"POST", "/v1/things/missing", 404, "not_found", "/v1/things/{id}"},
		{"POST", "/v1/things/other", 500, "internal", "/v1/things/{id}"},
		{"POST", "/v1/things/panic", 500, "internal", "/v1/things/{id}"},
		{"GET", "/v1/things/known", 405, "method_not_allowed", ""},
		{"GET", "/private-7731", 404, "not_found", "unmatched"},
	} {
		log.Reset()
		q := httptest.NewRequest(c.method, c.path+"?q=query-5512", strings.NewReader("body-9921"))
		q.Header.Set("Authorization", "Bearer token-4413")
		w := httptest.NewRecorder()
		r.ServeHTTP(w, q)
		var p struct{ Code, Message string }
		if err := json.Unmarshal(w.Body.Bytes(), &p); err != nil || w.Code != c.status || p.Code != c.code || p.Message == "" {
			t.Errorf("%s %s: %d %s", c.method, c.path, w.Code, w.Body)
		}
		if strings.Contains(w.Body.String(), "password") || w.Header().Get("Content-Type") != "application/json" {
			t.Errorf("%s: %v %s", c.path, w.Header(), w.Body)
		}
		var lines []map[string]any
		for l := range strings.Lines(log.String()) {
			m := map[string]any{}
			json.Unmarshal([]byte(l), &m)
			if m["msg"] == "request" {
				lines = append(lines, m)
			}
		}
		if len(lines) != 1 || lines[0]["status"] != float64(c.status) || lines[0]["method"] != c.method ||
			lines[0]["ms"] == nil || lines[0]["request_id"] != w.Header().Get("X-Request-Id") ||
			(c.route != "" && lines[0]["route"] != c.route) {
			t.Errorf("%s %s: log %v", c.method, c.path, lines)
		}
		for _, private := range []string{"token-4413", "body-9921", "query-5512", "private-7731"} {
			if strings.Contains(log.String(), private) {
				t.Errorf("%s: the log contains %q", c.path, private)
			}
		}
	}
	log.Reset()
	r.ServeHTTP(httptest.NewRecorder(), httptest.NewRequest("GET", "/healthz", nil))
	if log.Len() != 0 {
		t.Errorf("health check logged: %s", &log)
	}
}

func TestLimitCountsEachCallerApart(t *testing.T) {
	rdb := testRedis()
	rdb.Del(ctx, "rl:t:1.1.1.1", "rl:t:2.2.2.2")
	h := platform.Limit(rdb, "t", 3, platform.ClientAddress)(http.HandlerFunc(func(http.ResponseWriter, *http.Request) {}))
	call := func(ip string) *httptest.ResponseRecorder {
		r := httptest.NewRequest("GET", "/", nil)
		r.Header.Set("X-Real-Ip", ip)
		w := httptest.NewRecorder()
		h.ServeHTTP(w, r)
		return w
	}
	for range 3 {
		if w := call("1.1.1.1"); w.Code != 200 {
			t.Fatal(w.Code)
		}
	}
	if w := call("1.1.1.1"); w.Code != 429 || w.Header().Get("Retry-After") == "" || !strings.Contains(w.Body.String(), "rate_limited") {
		t.Fatal(w.Code, w.Body)
	}
	if w := call("2.2.2.2"); w.Code != 200 {
		t.Fatal("another caller was refused")
	}
}

func TestLimitDoesNotWaitForDeadRedis(t *testing.T) {
	rdb, err := platform.OpenRedis("redis://10.255.255.1:6379/0") // never answers
	if err != nil {
		t.Fatal(err)
	}
	start := time.Now()
	if !platform.Allow(ctx, rdb, "x", 1, time.Minute) {
		t.Fatal("refused because Redis is down")
	}
	if d := time.Since(start); d > time.Second {
		t.Fatal("waited", d)
	}
}

// Redis may lose everything. Events sent afterwards must still arrive.
func TestConsumerSurvivesWipedRedis(t *testing.T) {
	rdb := redis.NewClient(&redis.Options{Addr: env("TEST_REDIS", "127.0.0.1:6379"), DB: 14}) // DB 14 is wiped
	rdb.FlushDB(ctx)
	defer rdb.FlushDB(ctx)
	cctx, cancel := context.WithCancel(ctx)
	got := make(chan string, 10)
	done := make(chan struct{})
	go func() { // the same loop as Service.Every
		defer close(done)
		for cctx.Err() == nil {
			platform.Consume(cctx, rdb, "g", "c", func(_ context.Context, topic string, _ []byte) error { got <- topic; return nil })
			time.Sleep(50 * time.Millisecond)
		}
	}()
	send := func(topic string) {
		t.Helper()
		if err := rdb.XAdd(ctx, &redis.XAddArgs{Stream: platform.Stream, Values: map[string]any{"topic": topic, "payload": "{}"}}).Err(); err != nil {
			t.Fatal(err)
		}
		select {
		case v := <-got:
			if v != topic {
				t.Fatal(v)
			}
		case <-time.After(8 * time.Second):
			t.Fatal(topic, "never arrived")
		}
	}
	send("before")
	rdb.FlushDB(ctx)
	send("after")
	cancel()
	<-done
}
