package tests

import (
	"fmt"
	"net/http"
	"net/url"
	"strings"
	"sync"
	"testing"
	"time"

	"parkinglagbe/internal/auth"
	"parkinglagbe/internal/booking"
	"parkinglagbe/internal/garage"
)

// Step 10B: a driver books now and pays the owner at the garage.
func TestPayAtGarage(t *testing.T) {
	address, _ := supabase(t)
	b := newBooker(t)
	want := wants(t)
	keys := 0
	fresh := func(token string) { // no limit of the minute in the way
		for _, k := range testRedis().Keys(ctx, "rl:*:write:*").Val() {
			testRedis().Del(ctx, k)
		}
	}
	// place is a garage of a new owner that takes payment on the spot.
	type place struct{ id, ownerID, owner string }
	newPlace := func(t *testing.T, spaces int) place {
		t.Helper()
		id, token := signUp(t, "owner")
		g := mkgarage(t, b.adm, spaces)
		if _, err := b.adm.Exec(ctx, `update garage.garages set owner_id=$2::uuid, pay_at_garage=true, open_time='00:00', close_time='24:00' where id=$1::uuid`, g, id); err != nil {
			t.Fatal(err)
		}
		return place{g, id, token}
	}
	book := func(token, garageID, method string, h int) (int, body, string) {
		t.Helper()
		fresh(token)
		keys++
		return b.send(token, "POST", "/v1/bookings", fmt.Sprint("garage-pay-", keys), map[string]any{"garage_id": garageID, "start_time": at(h, 0), "end_time": at(h+2, 0), "payment_method": method})
	}
	press := func(token, id, button string) (int, body, string) {
		t.Helper()
		fresh(token)
		return b.send(token, "POST", "/v1/owner/bookings/"+id+"/"+button, "", nil)
	}
	mustBook := func(t *testing.T, token string, p place) string {
		t.Helper()
		code, m, text := book(token, p.id, "garage", 10)
		if want(code, 201, text); code != 201 {
			t.FailNow()
		}
		return m["id"].(string)
	}
	// starts moves a booking of two hours, so that it started this long ago.
	starts := func(id, ago, length string) {
		b.change(id, fmt.Sprintf(`start_time=now()-interval '%s', end_time=now()-interval '%s'+interval '%s', payment_deadline=now()-interval '%s'`, ago, ago, length, ago))
	}
	sweep := func(t *testing.T) {
		t.Helper()
		// As in production, more than one copy at once.
		var wg sync.WaitGroup
		for range 3 {
			wg.Go(func() {
				if err := b.s.Sweep(ctx); err != nil {
					t.Error(err)
				}
			})
		}
		wg.Wait()
	}
	state := func(id string) string {
		return one[string](t, b.adm, `select status||'/'||payment_status||case when no_show_at is null then '' else '/no-show' end from booking.bookings where id=$1::uuid`, id)
	}
	is := func(t *testing.T, id, want string) {
		t.Helper()
		if got := state(id); got != want {
			t.Errorf("booking is %s, want %s", got, want)
		}
	}

	t.Run("confirmed at once, and nothing to pay online", func(t *testing.T) {
		p := newPlace(t, 2)
		_, ana := signUp(t, "user")
		code, m, text := book(ana, p.id, "garage", 10)
		want(code, 201, text)
		id := m["id"].(string)
		if m["status"] != "confirmed" || m["payment_status"] != "pending" || m["payment_method"] != "garage" {
			t.Error(text)
		}
		if n := one[int](t, b.adm, `select count(*)::int from payment.v_payable_booking where id=$1::uuid`, id); n != 0 {
			t.Error("payment-service would take money for it")
		}
		if n := one[int](t, b.adm, `select count(*)::int from booking.outbox where topic='booking.confirmed' and payload->>'booking_id'=$1 and payload->>'payment_method'='garage'`, id); n != 1 {
			t.Error("events:", n)
		}
		_, m, text = b.get(ana, "/v1/bookings/"+id)
		if by, _ := time.Parse(time.RFC3339, fmt.Sprint(m["arrive_by"])); !by.Equal(at(10, 30)) || m["arrived"] != false || m["no_show"] != false {
			t.Error(text)
		}
		// Cancelling is free, and there is nothing to refund.
		code, _, text = b.send(ana, "POST", "/v1/bookings/"+id+"/cancel", "", nil)
		want(code, 204, text)
		if n := one[int](t, b.adm, `select count(*)::int from payment.v_refundable_booking where id=$1::uuid`, id); n != 0 {
			t.Error("payment-service would refund it")
		}
	})

	t.Run("the garage decides, and an unknown way is refused", func(t *testing.T) {
		p := newPlace(t, 2)
		_, ana := signUp(t, "user")
		if _, err := b.adm.Exec(ctx, `update garage.garages set pay_at_garage=false where id=$1::uuid`, p.id); err != nil {
			t.Fatal(err)
		}
		code, m, text := book(ana, p.id, "garage", 10)
		if want(code, 409, text); m["code"] != "garage_payment_unavailable" {
			t.Error(text)
		}
		code, _, text = book(ana, p.id, "cash", 10)
		want(code, 422, text)
		code, m, text = book(ana, p.id, "", 10) // as before this step
		if want(code, 201, text); m["payment_method"] != "online" || m["status"] != "pending_payment" {
			t.Error(text)
		}
	})

	t.Run("40 drivers at once for 2 spaces", func(t *testing.T) {
		p := newPlace(t, 2)
		var wg sync.WaitGroup
		codes := make(chan string, 40)
		for i := range 40 {
			u := user(t, b.adm, "user")
			wg.Go(func() {
				_, err := b.s.Create(ctx, u, fmt.Sprint("forty-", i), booking.NewBooking{GarageID: p.id, Start: at(10, 0), End: at(12, 0), Method: booking.AtGarage})
				codes <- booking.Code(err)
			})
		}
		wg.Wait()
		close(codes)
		n := map[string]int{}
		for c := range codes {
			n[c]++
		}
		if n[""] != 2 || n["PL004"] != 38 {
			t.Error(n)
		}
	})

	t.Run("one unpaid booking at a time", func(t *testing.T) {
		p, q := newPlace(t, 9), newPlace(t, 9)
		u, ana := signUp(t, "user")
		var wg sync.WaitGroup
		codes := make(chan string, 8)
		for i := range 8 {
			g := []string{p.id, q.id}[i%2]
			wg.Go(func() {
				_, err := b.s.Create(ctx, u, fmt.Sprint("same-", i), booking.NewBooking{GarageID: g, Start: at(10, 0), End: at(12, 0), Method: booking.AtGarage})
				codes <- booking.Code(err)
			})
		}
		wg.Wait()
		close(codes)
		n := map[string]int{}
		for c := range codes {
			n[c]++
		}
		if n[""] != 1 || n["23505"] != 7 {
			t.Error(n)
		}
		code, m, text := book(ana, q.id, "garage", 14)
		if want(code, 409, text); m["code"] != "unpaid_booking" {
			t.Error(text)
		}
		code, _, text = book(ana, q.id, "online", 14)
		want(code, 201, text)
		if got := b.quote(ana, q.id, at(16, 0), at(17, 0)); got["garage_refusal"] != "unpaid_booking" || got["pay_at_garage"] != true || got["pay_online"] != true {
			t.Error(got)
		}
	})

	t.Run("the same tap twice is one booking, and another way to pay is not the same", func(t *testing.T) {
		p := newPlace(t, 9)
		_, ana := signUp(t, "user")
		send := func(method string) (int, body, string) {
			return b.send(ana, "POST", "/v1/bookings", "one-key", map[string]any{"garage_id": p.id, "start_time": at(10, 0), "end_time": at(12, 0), "payment_method": method})
		}
		_, first, _ := send("garage")
		code, again, text := send("garage")
		if want(code, 201, text); first["id"] == nil || again["id"] != first["id"] {
			t.Error(first, again)
		}
		code, m, text := send("online")
		if want(code, 422, text); m["code"] != "key_reused" {
			t.Error(text)
		}
	})

	t.Run("only the owner of the garage can press, and only in time", func(t *testing.T) {
		p, other := newPlace(t, 2), newPlace(t, 2)
		_, ana := signUp(t, "user")
		id := mustBook(t, ana, p)
		for _, button := range []string{"arrival", "garage-payment"} {
			code, _, text := press(other.owner, id, button)
			want(code, 404, text)
			code, _, text = press(ana, id, button)
			want(code, 403, text)
			code, _, text = press("", id, button)
			want(code, 401, text)
			code, _, text = press(p.owner, "not-an-id", button)
			want(code, 404, text)
			code, m, text := press(p.owner, id, button) // it starts in two days
			if want(code, 409, text); m["code"] != "not_recordable" {
				t.Error(text)
			}
		}
		is(t, id, "confirmed/pending")
		b.change(id, `start_time=now()+interval '50 minutes', payment_deadline=now(), end_time=now()+interval '2 hours'`)
		code, _, text := press(p.owner, id, "arrival")
		want(code, 204, text)
		starts(id, "27 hours", "2 hours")
		sweep(t)
		is(t, id, "completed/pending")
		code, _, text = press(p.owner, id, "garage-payment") // 25 hours after the end
		want(code, 409, text)
	})

	t.Run("an online booking has no such buttons", func(t *testing.T) {
		p := newPlace(t, 2)
		_, ana := signUp(t, "user")
		_, m, _ := book(ana, p.id, "online", 10)
		id := m["id"].(string)
		for _, set := range []string{`status='pending_payment'`, `status='confirmed', payment_status='paid'`, `status='expired', payment_status='pending'`} {
			b.change(id, set+`, start_time=now()-interval '10 minutes', payment_deadline=now()-interval '10 minutes', end_time=now()+interval '1 hour'`)
			for _, button := range []string{"arrival", "garage-payment"} {
				before := state(id)
				code, _, text := press(p.owner, id, button)
				want(code, 409, text)
				is(t, id, before)
			}
		}
	})

	t.Run("nothing an owner does makes a booking paid", func(t *testing.T) {
		p := newPlace(t, 2)
		_, ana := signUp(t, "user")
		id := mustBook(t, ana, p)
		starts(id, "5 minutes", "2 hours")
		sweep(t)
		for range 2 { // a second press changes nothing
			code, _, text := press(p.owner, id, "garage-payment")
			want(code, 204, text)
		}
		is(t, id, "in_progress/paid_at_garage")
		if by := one[string](t, b.adm, `select garage_paid_by::text from booking.bookings where id=$1::uuid and garage_paid_at is not null`, id); by != p.ownerID {
			t.Error("recorded by", by)
		}
		// Not even the service's own login can call this money verified.
		svc := open(t, "svc_booking")
		if _, err := svc.Exec(ctx, `update booking.bookings set payment_status='paid', garage_paid_at=null, garage_paid_by=null where id=$1::uuid`, id); booking.Code(err) != "23514" {
			t.Error("paid:", err)
		}
		if _, err := svc.Exec(ctx, `update booking.bookings set payment_method='online' where id=$1::uuid`, id); err == nil {
			t.Error("the way to pay was changed")
		}
		// An event about money for it cannot do that either.
		b.s.OnEvent(ctx, "payment.succeeded", []byte(`{"payment_id":"00000000-0000-0000-0000-000000000001","booking_id":"`+id+`"}`))
		is(t, id, "in_progress/paid_at_garage")
	})

	t.Run("a no-show gives the space free", func(t *testing.T) {
		p := newPlace(t, 1)
		_, ana := signUp(t, "user")
		_, ben := signUp(t, "user")
		id := mustBook(t, ana, p)
		starts(id, "29 minutes", "2 hours")
		sweep(t)
		is(t, id, "in_progress/pending")
		starts(id, "31 minutes", "2 hours")
		sweep(t)
		is(t, id, "expired/pending/no-show")
		if n := one[int](t, b.adm, `select booking.peak_usage($1::uuid, now(), now()+interval '1 hour')`, p.id); n != 0 {
			t.Error("still holds", n)
		}
		_, m, text := b.get(ana, "/v1/bookings/"+id)
		if m["no_show"] != true || m["arrive_by"] != nil {
			t.Error(text)
		}

		// The owner had only forgotten the button, and the space is still free.
		code, _, text := press(p.owner, id, "arrival")
		want(code, 204, text)
		is(t, id, "in_progress/pending")

		// The same, but the space was given to someone else.
		b.change(id, `status='expired', arrived_at=null, no_show_at=now()`)
		taken := mustBook(t, ben, p)
		starts(taken, "1 minute", "2 hours")
		sweep(t)
		code, m, text = press(p.owner, id, "garage-payment")
		if want(code, 409, text); m["code"] != "space_given" {
			t.Error(text)
		}
		starts(id, "3 hours", "2 hours")
		code, _, text = press(p.owner, id, "garage-payment")
		want(code, 204, text)
		is(t, id, "completed/paid_at_garage")
	})

	t.Run("a short booking waits until its end", func(t *testing.T) {
		p := newPlace(t, 1)
		_, ana := signUp(t, "user")
		id := mustBook(t, ana, p)
		starts(id, "19 minutes", "20 minutes")
		sweep(t)
		is(t, id, "in_progress/pending")
		starts(id, "21 minutes", "20 minutes")
		sweep(t)
		is(t, id, "expired/pending/no-show")
	})

	t.Run("a driver who is here keeps the space, and the booking completes", func(t *testing.T) {
		p := newPlace(t, 1)
		_, ana := signUp(t, "user")
		id := mustBook(t, ana, p)
		starts(id, "5 minutes", "2 hours")
		code, _, text := press(p.owner, id, "arrival")
		want(code, 204, text)
		starts(id, "90 minutes", "2 hours")
		sweep(t)
		is(t, id, "in_progress/pending")
		starts(id, "121 minutes", "2 hours")
		sweep(t)
		is(t, id, "completed/pending")

		code, m, text := b.send(p.owner, "GET", "/v1/owner/bookings?list=past", "", nil)
		if want(code, 200, text); !strings.Contains(text, `"can_record_payment":true`) || !strings.Contains(text, `"can_record_arrival":false`) || len(m) == 0 {
			t.Error(text)
		}
		code, _, text = press(p.owner, id, "garage-payment")
		want(code, 204, text)
		is(t, id, "completed/paid_at_garage")
	})

	t.Run("after 2 no-shows only online, for 90 days", func(t *testing.T) {
		p := newPlace(t, 9)
		u, ana := signUp(t, "user")
		for range 2 {
			id := mustBook(t, ana, p)
			starts(id, "31 minutes", "2 hours")
			sweep(t)
			is(t, id, "expired/pending/no-show")
		}
		code, m, text := book(ana, p.id, "garage", 14)
		if want(code, 409, text); m["code"] != "no_shows" || m["message"] != "You missed 2 bookings, so you can only pay online for now" {
			t.Error(text)
		}
		if got := b.quote(ana, p.id, at(16, 0), at(17, 0)); got["garage_refusal"] != "no_shows" {
			t.Error(got)
		}
		code, _, text = book(ana, p.id, "online", 14)
		want(code, 201, text)
		if _, err := b.adm.Exec(ctx, `update booking.bookings set no_show_at=no_show_at-interval '91 days' where user_id=$1::uuid and no_show_at is not null`, u); err != nil {
			t.Fatal(err)
		}
		code, _, text = book(ana, p.id, "garage", 18)
		want(code, 201, text)
	})

	t.Run("without SSLCommerz", func(t *testing.T) {
		authn, err := auth.Middleware(ctx, address, "")
		if err != nil {
			t.Fatal(err)
		}
		off := caller(t, booking.Routes(&booking.Store{DB: open(t, "svc_booking"), Hold: 15 * time.Minute, OnlineOff: true}, authn, testRedis()))
		garages := caller(t, garage.Routes(&garage.Store{DB: open(t, "svc_garage"), OnlineOff: true}, authn, testRedis(), garage.Google{}))
		p := newPlace(t, 2)
		_, ana := signUp(t, "user")
		period := url.Values{"garage_id": {p.id}, "from": {at(10, 0).Format(time.RFC3339)}, "to": {at(12, 0).Format(time.RFC3339)}}.Encode()
		if _, q, text := off(ana, "GET", "/v1/bookings/quote?"+period, ""); q["pay_online"] != false || q["pay_at_garage"] != true || q["garage_refusal"] != "" {
			t.Error(text)
		}
		if _, d, text := garages("", "GET", "/v1/garages/"+p.id+"?"+period, ""); d["pay_online"] != false || d["pay_at_garage"] != true {
			t.Error(text)
		}
		// The search shows every garage, and recommends only those that can be paid.
		here := one[string](t, b.adm, `select 'lat='||latitude||'&lng='||longitude from garage.garages where id=$1::uuid`, p.id)
		_, found, text := garages("", "GET", "/v1/garages/search?vehicle=car&radius=25000&"+here+"&"+period, "")
		picks, _ := found["picks"].([]any)
		if len(picks) == 0 {
			t.Error("no recommendations:", text)
		}
		for _, pick := range picks {
			if g := pick.(map[string]any)["garage"].(map[string]any); g["pay_at_garage"] != true {
				t.Error("recommended, but nobody can pay it:", g["name"])
			}
		}
		// Booking needs a key in the header, which this helper does not send, so ask the store itself.
		s := &booking.Store{DB: open(t, "svc_booking"), Hold: 15 * time.Minute, OnlineOff: true}
		u := user(t, b.adm, "user")
		if _, err := s.Create(ctx, u, "off-1", booking.NewBooking{GarageID: p.id, Start: at(10, 0), End: at(12, 0)}); err != booking.ErrOnlineOff {
			t.Error(err)
		}
		if _, err := s.Create(ctx, u, "off-2", booking.NewBooking{GarageID: p.id, Start: at(10, 0), End: at(12, 0), Method: booking.AtGarage}); err != nil {
			t.Error(err)
		}
	})

	t.Run("the switch, and a review of a booking paid at the garage", func(t *testing.T) {
		authn, err := auth.Middleware(ctx, address, "")
		if err != nil {
			t.Fatal(err)
		}
		garages := caller(t, garage.Routes(&garage.Store{DB: open(t, "svc_garage")}, authn, testRedis(), garage.Google{}))
		p := newPlace(t, 2)
		_, ana := signUp(t, "user")
		id := mustBook(t, ana, p)
		// Switching it off leaves the bookings that were made.
		if code, g, text := garages(p.owner, "PATCH", "/v1/owner/garages/"+p.id, `{"pay_at_garage":false}`); code != http.StatusOK || g["pay_at_garage"] != false {
			t.Error(text)
		}
		if code, g, text := garages(p.owner, "PATCH", "/v1/owner/garages/"+p.id, `{"name":"Abir Home"}`); code != http.StatusOK || g["pay_at_garage"] != false {
			t.Error(text)
		}
		starts(id, "3 hours", "2 hours")
		b.change(id, `arrived_at=now()`)
		sweep(t)
		code, _, text := garages(ana, "POST", "/v1/bookings/"+id+"/review", `{"rating":5}`)
		want(code, 409, text) // not recorded as paid yet
		code, _, text = press(p.owner, id, "garage-payment")
		want(code, 204, text)
		code, _, text = garages(ana, "POST", "/v1/bookings/"+id+"/review", `{"rating":5}`)
		want(code, 204, text)
	})
}
