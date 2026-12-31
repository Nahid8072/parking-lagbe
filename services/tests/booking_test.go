package tests

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"slices"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"

	"parkinglagbe/internal/auth"
	"parkinglagbe/internal/booking"
)

type body = map[string]any

// booker calls the booking service as real people, over HTTP. TEST_API is the address of a
// running gateway, for example http://localhost:8000 with two copies behind it. Without it,
// two copies run inside the test.
type booker struct {
	*testing.T
	adm  *pgxpool.Pool
	apis []string
	s    *booking.Store
	mu   sync.Mutex
	n    int
}

func newBooker(t *testing.T) *booker {
	address, _ := supabase(t)
	b := &booker{T: t, adm: open(t, "postgres"), s: &booking.Store{DB: open(t, "svc_booking"), Hold: 15 * time.Minute}}
	if api := os.Getenv("TEST_API"); api != "" {
		b.apis = []string{api}
		return b
	}
	authn, err := auth.Middleware(ctx, address, "")
	if err != nil {
		t.Fatal(err)
	}
	for range 2 {
		copy := &booking.Store{DB: open(t, "svc_booking"), Hold: 15 * time.Minute}
		srv := httptest.NewServer(booking.Routes(copy, authn, testRedis()))
		t.Cleanup(srv.Close)
		b.apis = append(b.apis, srv.URL)
	}
	return b
}

// send goes to each copy in turn.
func (b *booker) send(token, method, path, key string, in any) (int, body, string) {
	b.Helper()
	b.mu.Lock()
	api := b.apis[b.n%len(b.apis)]
	b.n++
	b.mu.Unlock()
	text, _ := json.Marshal(in)
	r, _ := http.NewRequest(method, api+path, strings.NewReader(string(text)))
	r.Header.Set("Authorization", "Bearer "+token)
	r.Header.Set("Idempotency-Key", key)
	res, err := http.DefaultClient.Do(r)
	if err != nil {
		b.Error(err)
		return 0, nil, ""
	}
	defer res.Body.Close()
	out, _ := io.ReadAll(res.Body)
	m := body{}
	json.Unmarshal(out, &m)
	return res.StatusCode, m, string(out)
}

func (b *booker) get(token, path string) (int, body, string) {
	return b.send(token, "GET", path, "", nil)
}

func (b *booker) book(token, garage, key string, from, to time.Time) (int, body, string) {
	b.Helper()
	return b.send(token, "POST", "/v1/bookings", key, body{"garage_id": garage, "start_time": from, "end_time": to})
}

func (b *booker) quote(token, garage string, from, to time.Time) body {
	b.Helper()
	code, q, text := b.get(token, "/v1/bookings/quote?"+url.Values{"garage_id": {garage}, "from": {from.Format(time.RFC3339)}, "to": {to.Format(time.RFC3339)}}.Encode())
	if code != 200 {
		b.Fatal(code, text)
	}
	return q
}

func (b *booker) expect(code int, m body, text string, status int, problem string) {
	b.Helper()
	if got, _ := m["code"].(string); code != status || got != problem {
		b.Errorf("got %d %s, want %d %q", code, text, status, problem)
	}
}

func (b *booker) status(id any) string {
	b.Helper()
	return one[string](b.T, b.adm, `select status from booking.bookings where id=$1::uuid`, id)
}

// change skips the rules, to move a booking to another time or state.
func (b *booker) change(id any, set string) {
	b.Helper()
	tx, err := b.adm.Begin(ctx)
	if err != nil {
		b.Fatal(err)
	}
	defer tx.Rollback(ctx)
	for _, q := range []string{`alter table booking.bookings disable trigger user`,
		fmt.Sprintf(`update booking.bookings set %s where id='%s'`, set, id), `alter table booking.bookings enable trigger user`} {
		if _, err := tx.Exec(ctx, q); err != nil {
			b.Fatal(err)
		}
	}
	if err := tx.Commit(ctx); err != nil {
		b.Fatal(err)
	}
}

// Every row of PRD 28.4, through the HTTP API.
func TestBookingRules(t *testing.T) {
	b := newBooker(t)
	_, ana := signUp(t, "user")
	garage := func(spaces int) string { return mkgarage(t, b.adm, spaces) } // open 06:00 to 24:00, ৳45 an hour

	t.Run("valid period", func(t *testing.T) {
		g := garage(1)
		code, m, text := b.book(ana, g, g, at(10, 0), at(12, 30))
		b.expect(code, m, text, 201, "")
		if m["status"] != "pending_payment" || m["payment_status"] != "pending" || m["billable_hours"] != "3.00" || m["total_price"] != "135.00" {
			t.Error(text)
		}
		deadline, _ := time.Parse(time.RFC3339, m["payment_deadline"].(string))
		if left := time.Until(deadline); left < 14*time.Minute || left > 15*time.Minute+5*time.Second {
			t.Error("time to pay:", left)
		}
	})
	t.Run("refused periods", func(t *testing.T) {
		g := garage(1)
		for i, c := range []struct {
			from, to time.Time
			status   int
			code     string
		}{
			{at(12, 0), at(10, 0), 422, "invalid_time"},                                    // end before start
			{at(12, 0), at(12, 0), 422, "invalid_time"},                                    // no time at all
			{time.Now().Add(-time.Hour), time.Now().Add(time.Hour), 422, "invalid_time"},   // started already
			{at(5, 0), at(7, 0), 422, "garage_closed"},                                     // before it opens
			{at(23, 0), at(25, 0), 422, "garage_closed"},                                   // past midnight
			{at(10, 0).AddDate(1, 0, 0), at(11, 0).AddDate(1, 0, 0), 422, "invalid_input"}, // too far ahead
		} {
			code, m, text := b.book(ana, g, fmt.Sprint(g, i), c.from, c.to)
			b.expect(code, m, text, c.status, c.code)
		}
		if n := one[int](t, b.adm, `select count(*)::int from booking.bookings where garage_id=$1::uuid`, g); n != 0 {
			t.Error("bookings made:", n)
		}
	})
	t.Run("closed and unknown garage", func(t *testing.T) {
		g := garage(1)
		b.adm.Exec(ctx, `update garage.garages set is_active=false where id=$1::uuid`, g)
		for _, id := range []string{g, "00000000-0000-0000-0000-000000000000"} {
			code, m, text := b.book(ana, id, "gone"+g+id, at(10, 0), at(11, 0))
			b.expect(code, m, text, 409, "garage_unavailable")
		}
	})
	t.Run("full garage, adjacent periods, cancel", func(t *testing.T) {
		g := garage(1)
		_, first, _ := b.book(ana, g, g+"1", at(10, 0), at(11, 0))
		code, m, text := b.book(ana, g, g+"2", at(10, 30), at(11, 30))
		b.expect(code, m, text, 409, "capacity_unavailable")
		for i, h := range []int{9, 11} {
			code, m, text = b.book(ana, g, fmt.Sprint(g, "next", i), at(h, 0), at(h+1, 0))
			b.expect(code, m, text, 201, "")
		}
		path := "/v1/bookings/" + first["id"].(string) + "/cancel"
		for range 2 { // the second is a retry after a lost answer
			code, m, text = b.send(ana, "POST", path, "", nil)
			b.expect(code, m, text, 204, "")
		}
		if n := one[int](t, b.adm, `select count(*)::int from booking.booking_status_history where booking_id=$1::uuid`, first["id"]); n != 2 {
			t.Error("history rows:", n)
		}
		code, m, text = b.book(ana, g, g+"3", at(10, 0), at(11, 0))
		b.expect(code, m, text, 201, "")
	})
	t.Run("unpaid booking expires, and its space is free at the deadline", func(t *testing.T) {
		g := garage(1)
		_, m, _ := b.book(ana, g, g+"1", at(10, 0), at(11, 0))
		if q := b.quote(ana, g, at(10, 0), at(11, 0)); q["spaces_left"] != 0.0 {
			t.Error(q)
		}
		b.change(m["id"], `payment_deadline=now()`)
		if q := b.quote(ana, g, at(10, 0), at(11, 0)); q["spaces_left"] != 1.0 { // before anything has swept
			t.Error(q)
		}
		if err := b.s.Sweep(ctx); err != nil {
			t.Fatal(err)
		}
		if s := b.status(m["id"]); s != "expired" {
			t.Error(s)
		}
		code, c, text := b.send(ana, "POST", "/v1/bookings/"+m["id"].(string)+"/cancel", "", nil)
		b.expect(code, c, text, 409, "not_cancellable")
	})
	t.Run("a completed booking frees its space, and a started one cannot be cancelled", func(t *testing.T) {
		g := garage(1)
		_, m, _ := b.book(ana, g, g+"1", at(10, 0), at(11, 0))
		b.change(m["id"], `status='confirmed', payment_status='paid', payment_deadline=now()-interval '2 h', start_time=now()-interval '1 h', end_time=now()+interval '1 h'`)
		if err := b.s.Sweep(ctx); err != nil {
			t.Fatal(err)
		}
		if s := b.status(m["id"]); s != "in_progress" {
			t.Error(s)
		}
		used := func() int {
			return one[int](t, b.adm, `select booking.peak_usage($1::uuid, now(), now() + interval '1 minute')`, g)
		}
		if used() != 1 {
			t.Error("an active booking holds no space")
		}
		code, c, text := b.send(ana, "POST", "/v1/bookings/"+m["id"].(string)+"/cancel", "", nil)
		b.expect(code, c, text, 409, "not_cancellable")
		b.change(m["id"], `end_time=now()`)
		if err := b.s.Sweep(ctx); err != nil {
			t.Fatal(err)
		}
		if s := b.status(m["id"]); s != "completed" || used() != 0 {
			t.Error(s, used())
		}
	})
}

// 40 people press the button at the same moment, and two copies of the service answer them.
func TestTwoCopiesAndTheLastSpaces(t *testing.T) {
	b := newBooker(t)
	g := mkgarage(t, b.adm, 2)
	tokens := make([]string, 4) // one person may write 30 times a minute
	for i := range tokens {
		_, tokens[i] = signUp(t, "user")
	}
	var wg sync.WaitGroup
	var mu sync.Mutex
	got := map[string]int{}
	start := make(chan struct{})
	for i := range 40 {
		wg.Go(func() {
			<-start
			code, m, _ := b.book(tokens[i%4], g, fmt.Sprint(g, i), at(10, 0), at(12, 0))
			mu.Lock()
			got[fmt.Sprint(code, " ", m["code"])]++
			mu.Unlock()
		})
	}
	close(start)
	wg.Wait()
	if got["201 <nil>"] != 2 || got["409 capacity_unavailable"] != 38 {
		t.Fatal(got)
	}
	if n := one[int](t, b.adm, `select count(*)::int from booking.bookings where garage_id=$1::uuid`, g); n != 2 {
		t.Fatal("rows:", n)
	}
}

func TestSameKeyTwice(t *testing.T) {
	b := newBooker(t)
	_, ana := signUp(t, "user")
	_, ben := signUp(t, "user")
	g := mkgarage(t, b.adm, 3)
	var wg sync.WaitGroup
	ids := make([]any, 6)
	for i := range ids {
		wg.Go(func() {
			_, m, _ := b.book(ana, g, "one"+g, at(10, 0), at(11, 0))
			ids[i] = m["id"]
		})
	}
	wg.Wait()
	if ids[0] == nil || slices.ContainsFunc(ids, func(id any) bool { return id != ids[0] }) {
		t.Fatal(ids)
	}
	// A key says "the same booking again". For another time that would be a lie.
	code, m, text := b.book(ana, g, "one"+g, at(12, 0), at(13, 0))
	b.expect(code, m, text, 422, "key_reused")
	// Keys belong to a person.
	code, m, text = b.book(ben, g, "one"+g, at(10, 0), at(11, 0))
	if b.expect(code, m, text, 201, ""); m["id"] == ids[0] {
		t.Error("got the booking of someone else")
	}
	code, m, text = b.book(ana, g, "", at(10, 0), at(11, 0))
	b.expect(code, m, text, 422, "invalid_input")
}

func TestBookingsBelongToOnePerson(t *testing.T) {
	b := newBooker(t)
	anaID, ana := signUp(t, "user")
	_, ben := signUp(t, "user")
	ownerID, owner := signUp(t, "owner")
	_, otherOwner := signUp(t, "owner")
	g, second := mkgarage(t, b.adm, 5), mkgarage(t, b.adm, 5)
	b.adm.Exec(ctx, `update garage.garages set owner_id=$1::uuid where id = any($2::uuid[])`, ownerID, []string{g, second})
	b.adm.Exec(ctx, `update account.profiles set full_name='Ana Begum', phone='+8801712345678' where id=$1::uuid`, anaID)
	vehicle := func(kind string) string {
		return one[string](t, b.adm, `insert into account.vehicles(user_id,vehicle_type,registration_number) values($1::uuid,$2,$2||' 12-3456') returning id::text`, anaID, kind)
	}
	in := body{"garage_id": g, "start_time": at(10, 0), "end_time": at(11, 0), "vehicle_id": vehicle("motorcycle")}
	code, m, text := b.send(ana, "POST", "/v1/bookings", g+"bike", in)
	b.expect(code, m, text, 422, "wrong_vehicle")
	in["vehicle_id"] = vehicle("car")
	code, m, text = b.send(ben, "POST", "/v1/bookings", g+"theirs", in)
	b.expect(code, m, text, 403, "forbidden")
	code, m, text = b.send(ana, "POST", "/v1/bookings", g, in)
	b.expect(code, m, text, 201, "")
	path := "/v1/bookings/" + m["id"].(string)

	code, m, text = b.get(ana, path)
	if b.expect(code, m, text, 200, ""); m["garage_name"] != "Abir Home" || m["vehicle_number"] != "car 12-3456" || m["hourly_rate"] != "45.00" || m["now"] == nil {
		t.Error(text)
	}
	code, m, text = b.get(ben, path)
	b.expect(code, m, text, 404, "not_found")
	code, m, text = b.send(ben, "POST", path+"/cancel", "", nil)
	b.expect(code, m, text, 404, "not_found")
	if _, _, text = b.get(ben, "/v1/bookings"); strings.TrimSpace(text) != `{"bookings":[],"more":false}` {
		t.Error(text)
	}
	code, m, text = b.get(ana, "/v1/bookings/not-an-id")
	b.expect(code, m, text, 404, "not_found")
	code, m, text = b.get("", path)
	b.expect(code, m, text, 401, "unauthenticated")
	// An owner has a list of their own, and it is not for customers.
	code, m, text = b.get(owner, path)
	b.expect(code, m, text, 403, "forbidden")
	code, m, text = b.get(ana, "/v1/owner/bookings?list=upcoming")
	b.expect(code, m, text, 403, "forbidden")

	code, m, text = b.get(owner, "/v1/owner/bookings?list=upcoming")
	b.expect(code, m, text, 200, "")
	list := m["bookings"].([]any)
	if len(list) != 1 || list[0].(body)["customer_name"] != "Ana Begum" || list[0].(body)["vehicle_number"] != "car 12-3456" {
		t.Fatal(text)
	}
	for _, private := range []string{anaID, "8801712345678", "example.com", "user_id", "phone"} {
		if strings.Contains(text, private) {
			t.Errorf("the owner can see %q", private)
		}
	}
	for path, want := range map[string]int{"list=active": 0, "list=past": 0, "list=upcoming&garage_id=" + g: 1, "list=upcoming&garage_id=" + second: 0} {
		if _, m, text = b.get(owner, "/v1/owner/bookings?"+path); len(m["bookings"].([]any)) != want {
			t.Error(path, text)
		}
	}
	for _, path := range []string{"list=upcoming", "list=upcoming&garage_id=" + g} {
		if _, m, text = b.get(otherOwner, "/v1/owner/bookings?"+path); len(m["bookings"].([]any)) != 0 {
			t.Error("another owner sees", text)
		}
	}
	for _, path := range []string{"", "list=all", "list=past&garage_id=x"} {
		code, m, text = b.get(owner, "/v1/owner/bookings?"+path)
		b.expect(code, m, text, 422, "invalid_input")
	}
}

func TestBookingLists(t *testing.T) {
	b := newBooker(t)
	anaID, ana := signUp(t, "user")
	ownerID, owner := signUp(t, "owner")
	g := mkgarage(t, b.adm, 50)
	b.adm.Exec(ctx, `update garage.garages set owner_id=$1::uuid where id=$2::uuid`, ownerID, g)
	// 45 bookings. Many start at the same time, so the pages must not depend on the time alone.
	for i := range 45 {
		if _, err := b.s.Create(ctx, anaID, fmt.Sprint(i), booking.NewBooking{GarageID: g, Start: at(10+i%3, 0), End: at(14, 0)}); err != nil {
			t.Fatal(err)
		}
	}
	cancelled := one[string](t, b.adm, `select id::text from booking.bookings where user_id=$1::uuid limit 1`, anaID)
	if err := b.s.Cancel(ctx, anaID, cancelled, ""); err != nil {
		t.Fatal(err)
	}
	walk := func(token, path string, newestFirst bool) (n int) {
		t.Helper()
		seen, after, last := map[string]bool{}, "", ""
		for range 10 {
			code, m, text := b.get(token, path+"&after="+after)
			b.expect(code, m, text, 200, "")
			for _, x := range m["bookings"].([]any) {
				id, start := x.(body)["id"].(string), x.(body)["start_time"].(string)
				if seen[id] || (last != "" && start != last && (start < last) != newestFirst) {
					t.Errorf("%s: %s %s after %s", path, id, start, last)
				}
				seen[id], after, last = true, id, start
			}
			if m["more"] != true {
				break
			}
		}
		return len(seen)
	}
	for path, want := range map[string]int{"status=": 45, "status=pending_payment": 44, "status=cancelled": 1, "status=confirmed": 0} {
		if n := walk(ana, "/v1/bookings?"+path, true); n != want {
			t.Errorf("%s: %d, want %d", path, n, want)
		}
	}
	if n := walk(owner, "/v1/owner/bookings?list=upcoming", false); n != 44 {
		t.Error("upcoming:", n)
	}
	if n := walk(owner, "/v1/owner/bookings?list=past", true); n != 1 {
		t.Error("past:", n)
	}
	code, m, text := b.get(ana, "/v1/bookings?status=nonsense")
	b.expect(code, m, text, 422, "invalid_input")
}

func TestQuote(t *testing.T) {
	b := newBooker(t)
	_, ana := signUp(t, "user")
	g := mkgarage(t, b.adm, 2)
	b.adm.Exec(ctx, `update garage.garages set close_time='22:00' where id=$1::uuid`, g)
	for i, to := range []int{12, 11} { // two until 11:00, then one until 12:00
		if code, _, text := b.book(ana, g, fmt.Sprint(g, i), at(10, 0), at(to, 0)); code != 201 {
			t.Fatal(text)
		}
	}
	q := b.quote(ana, g, at(11, 0), at(12, 15))
	if q["billable_hours"] != "2" || q["total_price"] != "90.00" || q["hourly_rate"] != "45.00" || q["spaces_left"] != 1.0 || q["is_open"] != true ||
		q["hold_minutes"] != 15.0 || q["close_time"] != "22:00" || fmt.Sprint(q["full"]) != "[10:00 10:30]" {
		t.Error(q)
	}
	if q = b.quote(ana, g, at(9, 0), at(11, 0)); q["spaces_left"] != 0.0 {
		t.Error(q)
	}
	for _, c := range [][2]time.Time{{at(5, 0), at(7, 0)}, {at(21, 30), at(22, 30)}, {at(23, 0), at(24, 0)}} {
		if q = b.quote(ana, g, c[0], c[1]); q["is_open"] != false {
			t.Error(c, q)
		}
	}
	if q = b.quote(ana, g, at(21, 0), at(22, 0)); q["is_open"] != true {
		t.Error(q)
	}
	code, m, text := b.get(ana, "/v1/bookings/quote?garage_id="+g)
	b.expect(code, m, text, 422, "invalid_input")
	b.adm.Exec(ctx, `update garage.garages set is_suspended=true where id=$1::uuid`, g)
	code, m, text = b.get(ana, "/v1/bookings/quote?"+url.Values{"garage_id": {g}, "from": {at(10, 0).Format(time.RFC3339)}, "to": {at(11, 0).Format(time.RFC3339)}}.Encode())
	b.expect(code, m, text, 409, "garage_unavailable")
}
