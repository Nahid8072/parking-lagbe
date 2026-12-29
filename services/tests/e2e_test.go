// Package tests runs the reference rules against a real PostgreSQL and Redis.
//
// Defaults suit `npx supabase start` plus Redis on port 6379. Run it on a freshly
// reset database: npx supabase db reset && go test ./tests/
package tests

import (
	"context"
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rand"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"math"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"
	"parkinglagbe/internal/auth"
	"parkinglagbe/internal/booking"
	"parkinglagbe/internal/garage"
	"parkinglagbe/internal/payment"
	"parkinglagbe/internal/platform"
)

var ctx = context.Background()

func env(name, fallback string) string {
	if v := os.Getenv(name); v != "" {
		return v
	}
	return fallback
}

func testRedis() *redis.Client {
	return redis.NewClient(&redis.Options{Addr: env("TEST_REDIS", "127.0.0.1:6379"), DB: 15}) // DB 15 is wiped
}

func open(t *testing.T, u string) *pgxpool.Pool {
	password := "local" // supabase/seed.sql
	if u == "postgres" {
		password = "postgres"
	}
	p, err := platform.OpenDB(ctx, fmt.Sprintf("postgres://%s:%s@%s", u, password, env("TEST_DB", "127.0.0.1:54322/postgres")))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(p.Close)
	return p
}
func one[T any](t *testing.T, p *pgxpool.Pool, q string, a ...any) (v T) {
	t.Helper()
	if err := p.QueryRow(ctx, q, a...).Scan(&v); err != nil {
		t.Fatal(q, err)
	}
	return
}
func user(t *testing.T, p *pgxpool.Pool, role string) string {
	return one[string](t, p, `insert into auth.users(id, raw_user_meta_data) values (gen_random_uuid(), jsonb_build_object('full_name','T','role',$1::text)) returning id::text`, role)
}
func mkgarage(t *testing.T, p *pgxpool.Pool, spaces int) string {
	return one[string](t, p, `insert into garage.garages(owner_id,name,address,district,area,latitude,longitude,price_per_hour,total_spaces,vehicle_type,open_time,close_time)
	 values($1::uuid,'Abir Home','445','Dhaka','Matikata',23.82,90.39,45,$2::int,'car','06:00','24:00') returning id::text`, user(t, p, "owner"), spaces)
}

var dhaka = time.FixedZone("d", 6*3600)

func at(h, m int) time.Time {
	n := time.Now().In(dhaka).AddDate(0, 0, 2)
	return time.Date(n.Year(), n.Month(), n.Day(), h, m, 0, 0, dhaka)
}

func TestAll(t *testing.T) {
	adm, svc := open(t, "postgres"), open(t, "svc_booking")
	s := &booking.Store{DB: svc, Hold: 15 * time.Minute}
	u := user(t, adm, "user")
	if r := one[string](t, adm, `select role from account.profiles where id=$1::uuid`, user(t, adm, "admin")); r != "user" {
		t.Fatal("admin self-assign", r)
	}

	t.Run("concurrent last slot", func(t *testing.T) {
		g := mkgarage(t, adm, 2)
		var wg sync.WaitGroup
		var mu sync.Mutex
		got := map[string]int{}
		for i := range 40 {
			wg.Add(1)
			go func() {
				defer wg.Done()
				_, err := s.Create(ctx, u, fmt.Sprint(g, i), booking.NewBooking{GarageID: g, Start: at(10, 0), End: at(12, 0)})
				mu.Lock()
				got[booking.Code(err)]++
				mu.Unlock()
			}()
		}
		wg.Wait()
		if got[""] != 2 || got["PL004"] != 38 {
			t.Fatal(got)
		}
	})
	t.Run("same key concurrently", func(t *testing.T) {
		g := mkgarage(t, adm, 1)
		ids := sync.Map{}
		var wg sync.WaitGroup
		for range 10 {
			wg.Add(1)
			go func() {
				defer wg.Done()
				b, err := s.Create(ctx, u, "k"+g, booking.NewBooking{GarageID: g, Start: at(10, 0), End: at(11, 15)})
				if err != nil {
					t.Error(err)
				}
				ids.Store(b.ID+b.TotalPrice, 1)
			}()
		}
		wg.Wait()
		n := 0
		ids.Range(func(k, _ any) bool {
			n++
			if !strings.HasSuffix(k.(string), "90.00") {
				t.Error(k)
			}
			return true
		})
		if n != 1 {
			t.Fatal(n)
		}
	})
	mk := func(g, k string, a, b time.Time) (booking.Booking, error) {
		return s.Create(ctx, u, g+k, booking.NewBooking{GarageID: g, Start: a, End: b})
	}
	want := func(t *testing.T, err error, code string) {
		t.Helper()
		if booking.Code(err) != code || (code == "" && err != nil) {
			t.Fatalf("want %q got %v", code, err)
		}
	}
	t.Run("rules", func(t *testing.T) {
		g := mkgarage(t, adm, 2)
		_, e := mk(g, "a", at(10, 0), at(11, 0))
		want(t, e, "")
		_, e = mk(g, "b", at(11, 0), at(12, 0))
		want(t, e, "")
		_, e = mk(g, "c", at(10, 0), at(12, 0))
		want(t, e, "") // peak is 1, not 2
		_, e = mk(g, "d", at(10, 30), at(11, 30))
		want(t, e, "PL004")
		_, e = mk(g, "e", at(5, 0), at(7, 0))
		want(t, e, "PL003")
		_, e = mk(g, "f", at(23, 0), at(24, 0))
		want(t, e, "")
		_, e = mk(g, "g", at(23, 0), at(24, 30))
		want(t, e, "PL003")
		_, e = mk(g, "h", at(9, 0), at(8, 0))
		if e == nil {
			t.Fatal("end before start")
		}
		t.Log(booking.Code(e))
		_, e = mk(g, "h0", at(9, 0), at(9, 0))
		if e == nil {
			t.Fatal("zero")
		}
		t.Log(booking.Code(e))
		_, e = mk(g, "i", at(10, 0).AddDate(0, 0, -5), at(11, 0).AddDate(0, 0, -5))
		t.Log(e)
		if e == nil {
			t.Fatal()
		}
		_, e = svc.Exec(ctx, `update booking.bookings set status='confirmed' where garage_id=$1::uuid`, g)
		want(t, e, "PL001")
		_, e = svc.Exec(ctx, `update booking.bookings set total_price=1 where garage_id=$1::uuid`, g)
		want(t, e, "PL001")
		_, e = open(t, "svc_garage").Exec(ctx, `update garage.garages set total_spaces=1 where id=$1::uuid`, g)
		want(t, e, "PL005")
		_, e = open(t, "svc_garage").Exec(ctx, `update garage.garages set avg_rating=5 where id=$1::uuid`, g)
		want(t, e, "42501")
		_, e = open(t, "svc_garage").Exec(ctx, `select * from booking.bookings`)
		want(t, e, "42501")
	})
	t.Run("cancel frees", func(t *testing.T) {
		g := mkgarage(t, adm, 1)
		b, _ := mk(g, "a", at(10, 0), at(11, 0))
		if e := s.Cancel(ctx, user(t, adm, "user"), b.ID, "x"); !errors.Is(e, booking.ErrNotFound) {
			t.Fatal(e)
		}
		want(t, s.Cancel(ctx, u, b.ID, "x"), "")
		if by := one[string](t, adm, `select changed_by::text from booking.booking_status_history where booking_id=$1::uuid and new_status='cancelled'`, b.ID); by != u {
			t.Fatal(by)
		}
		_, e := mk(g, "b", at(10, 0), at(11, 0))
		want(t, e, "")
	})
	t.Run("pay, relay, confirm, late, refund, complete, review", func(t *testing.T) {
		rdb := testRedis()
		rdb.FlushDB(ctx)
		pay := open(t, "svc_payment")
		g := mkgarage(t, adm, 1)
		b, _ := mk(g, "a", at(10, 0), at(11, 0))
		newPay := func(id string) string {
			return one[string](t, pay, `insert into payment.payments(booking_id,user_id,provider,amount) values($1::uuid,$2::uuid,'sslcommerz',45) returning id::text`, id, u)
		}
		p := newPay(b.ID)
		if n := one[int](t, pay, `select count(*)::int from payment.v_payable_booking where id=$1::uuid`, b.ID); n != 1 {
			t.Fatal()
		}
		for range 3 {
			if e := payment.MarkPaid(ctx, pay, p, "bank"+p); e != nil {
				t.Fatal(e)
			}
		}
		if n := one[int](t, adm, `select count(*)::int from payment.outbox where payload->>'payment_id'=$1`, p); n != 1 {
			t.Fatal(n)
		}
		cctx, cancel := context.WithCancel(ctx)
		done := make(chan struct{})
		go func() { platform.Consume(cctx, rdb, "booking", "c1", s.OnEvent); close(done) }()
		var wg sync.WaitGroup
		for range 4 {
			wg.Add(1)
			go func() {
				defer wg.Done()
				if e := platform.RelayOutbox(ctx, pay, rdb, "payment"); e != nil {
					t.Error(e)
				}
			}()
		}
		wg.Wait()
		if n := rdb.XLen(ctx, platform.Stream).Val(); n != 1 {
			t.Fatal("stream", n)
		}
		time.Sleep(400 * time.Millisecond)
		st := func(id string) string {
			return one[string](t, adm, `select status from booking.bookings where id=$1::uuid`, id)
		}
		if st(b.ID) != "confirmed" {
			t.Fatal(st(b.ID))
		}
		ev := func(p, b string) {
			t.Helper()
			if e := s.OnEvent(ctx, "payment.succeeded", []byte(fmt.Sprintf(`{"payment_id":%q,"booking_id":%q}`, p, b))); e != nil {
				t.Fatal(e)
			}
		}
		unf := func(p string) int {
			return one[int](t, adm, `select count(*)::int from booking.outbox where topic='booking.unfulfillable' and payload->>'payment_id'=$1`, p)
		}
		ev(p, b.ID)
		if unf(p) != 0 {
			t.Fatal("redelivery refunds")
		}
		p2 := newPay(b.ID)
		ev(p2, b.ID)
		if unf(p2) != 1 {
			t.Fatal("double pay not refunded")
		}
		// late payment: hold lapses
		lapse := func(id string) {
			adm.Exec(ctx, `update booking.bookings set payment_deadline=now()-interval '1 min' where id=$1::uuid`, id)
		}
		l, _ := mk(g, "l", at(14, 0), at(15, 0))
		lapse(l.ID)
		n, e := mk(g, "n", at(14, 0), at(15, 0))
		want(t, e, "") // space freed even before the sweep
		for range 2 {
			if e := s.Sweep(ctx); e != nil {
				t.Fatal(e)
			}
		}
		if st(l.ID) != "expired" {
			t.Fatal(st(l.ID))
		}
		pl := newPay(l.ID)
		ev(pl, l.ID)
		if st(l.ID) != "expired" || unf(pl) != 1 {
			t.Fatal("late, full")
		}
		s.Cancel(ctx, u, n.ID, "")
		pm := newPay(l.ID)
		ev(pm, l.ID)
		if st(l.ID) != "confirmed" {
			t.Fatal("late, free")
		}
		cancel()
		<-done
		// review
		rev := `insert into garage.reviews(booking_id,garage_id,user_id,rating) values($1::uuid,$2::uuid,$3::uuid,4)`
		gs := open(t, "svc_garage")
		_, e = gs.Exec(ctx, rev, b.ID, g, u)
		want(t, e, "PL006")
		tx, _ := adm.Begin(ctx)
		tx.Exec(ctx, `alter table booking.bookings disable trigger user`)
		tx.Exec(ctx, `update booking.bookings set start_time=now()-interval '3h',payment_deadline=now()-interval '3h', end_time=now()-interval '1h' where id=$1::uuid`, b.ID)
		tx.Exec(ctx, `alter table booking.bookings enable trigger user`)
		tx.Commit(ctx)
		s.Sweep(ctx)
		if st(b.ID) != "completed" {
			t.Fatal(st(b.ID))
		}
		_, e = gs.Exec(ctx, rev, b.ID, g, u)
		want(t, e, "")
		_, e = gs.Exec(ctx, rev, b.ID, g, u)
		want(t, e, "23505")
		if r := one[string](t, adm, `select avg_rating||'/'||review_count from garage.garages where id=$1::uuid`, g); r != "4.00/1" {
			t.Fatal(r)
		}
		gs.Exec(ctx, `delete from garage.reviews where booking_id=$1::uuid`, b.ID)
		if r := one[string](t, adm, `select avg_rating||'/'||review_count from garage.garages where id=$1::uuid`, g); r != "0.00/0" {
			t.Fatal(r)
		}
	})
	t.Run("search", func(t *testing.T) {
		q, _ := os.ReadFile("../internal/garage/search.sql")
		rows, err := open(t, "svc_garage").Query(ctx, string(q), 90.39, 23.82, 5000.0, at(10, 0), at(11, 0), "car")
		if err != nil {
			t.Fatal(err)
		}
		n := 0
		for rows.Next() {
			n++
			v, _ := rows.Values()
			if n == 1 {
				t.Log(v)
			}
		}
		if rows.Err() != nil || n == 0 {
			t.Fatal(rows.Err(), n)
		}
	})
	t.Run("role in token", func(t *testing.T) {
		r := one[string](t, adm, `select account.access_token_hook(jsonb_build_object('user_id',$1::text,'claims','{}'::jsonb))#>>'{claims,user_role}'`, u)
		if r != "user" {
			t.Fatal(r)
		}
	})
}

func TestAuth(t *testing.T) {
	k, _ := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
	b := func(x []byte) string { return base64.RawURLEncoding.EncodeToString(x) }
	pub, _ := k.PublicKey.Bytes()
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]any{"keys": []any{map[string]string{"kty": "EC", "crv": "P-256", "alg": "ES256", "use": "sig", "kid": "1", "x": b(pub[1:33]), "y": b(pub[33:])}}})
	}))
	defer srv.Close()
	mw, err := auth.Middleware(ctx, srv.URL, "")
	if err != nil {
		t.Fatal(err)
	}
	h := booking.Routes(&booking.Store{}, mw, testRedis())
	call := func(role, aud string, exp time.Duration, m jwt.SigningMethod, key any) int {
		tk := jwt.NewWithClaims(m, auth.Claims{UserRole: role, RegisteredClaims: jwt.RegisteredClaims{Subject: "x", Issuer: srv.URL + "/auth/v1", Audience: jwt.ClaimStrings{aud}, ExpiresAt: jwt.NewNumericDate(time.Now().Add(exp))}})
		tk.Header["kid"] = "1"
		s, _ := tk.SignedString(key)
		r := httptest.NewRequest("POST", "/v1/bookings/", strings.NewReader("{}"))
		r.Header.Set("Authorization", "Bearer "+s)
		w := httptest.NewRecorder()
		h.ServeHTTP(w, r)
		return w.Code
	}
	es := jwt.SigningMethodES256
	got := []int{call("user", "authenticated", time.Hour, es, k), call("owner", "authenticated", time.Hour, es, k), call("suspended", "authenticated", time.Hour, es, k), call("user", "anon", time.Hour, es, k), call("user", "authenticated", -time.Hour, es, k), call("user", "authenticated", time.Hour, jwt.SigningMethodHS256, []byte("a"))}
	if fmt.Sprint(got) != "[422 403 401 401 401 401]" {
		t.Fatal(got)
	}
}
func TestSSL(t *testing.T) {
	v := payment.Validation{Status: "VALID", TranID: "t", Amount: "135.00", Currency: "BDT", RiskLevel: "0"}
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { json.NewEncoder(w).Encode(v) }))
	defer srv.Close()
	c := payment.NewSSLCommerz(srv.URL, "s", "p")
	if _, e := c.Verify(ctx, "v", "t", "135"); e != nil {
		t.Fatal(e)
	}
	if _, e := c.Verify(ctx, "v", "t", "136"); !errors.Is(e, payment.ErrRejected) {
		t.Fatal(e)
	}
	if _, e := c.Verify(ctx, "v", "z", "135"); !errors.Is(e, payment.ErrRejected) {
		t.Fatal(e)
	}
	v.RiskLevel = "1"
	if _, e := c.Verify(ctx, "v", "t", "135"); !errors.Is(e, payment.ErrRejected) {
		t.Fatal(e)
	}
}
func TestRankAndLimit(t *testing.T) {
	r := garage.Rank([]garage.Candidate{{ID: "a", DistanceM: 400, Price: 50}, {ID: "b", DistanceM: 4000, Price: 50, AvgRating: 5, Reviews: 1}}, 5000, garage.DefaultWeights)
	if r[0].ID != "a" || math.IsNaN(r[0].Score) {
		t.Fatal(r)
	}
	rdb := testRedis()
	rdb.Del(ctx, "rl:x")
	n := 0
	for range 8 {
		if platform.Allow(ctx, rdb, "x", 5, time.Minute) {
			n++
		}
	}
	if n != 5 {
		t.Fatal(n)
	}
	if !platform.Allow(ctx, redis.NewClient(&redis.Options{Addr: "localhost:1", MaxRetries: -1}), "x", 1, time.Minute) {
		t.Fatal()
	}
}
