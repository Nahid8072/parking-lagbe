package tests

import (
	"encoding/json"
	"fmt"
	"strings"
	"testing"
	"time"

	"parkinglagbe/internal/auth"
	"parkinglagbe/internal/booking"
	"parkinglagbe/internal/garage"
)

// PRD 28.6, over HTTP with real sign-ins and the services' own database logins.
func TestReviews(t *testing.T) {
	url, _ := supabase(t)
	authn, err := auth.Middleware(ctx, url, "")
	if err != nil {
		t.Fatal(err)
	}
	b, rdb := newBooker(t), testRedis()
	send, want := caller(t, garage.Routes(&garage.Store{DB: open(t, "svc_garage")}, authn, rdb, garage.Google{})), wants(t)
	anaID, ana := signUp(t, "user")
	benID, ben := signUp(t, "user")
	_, owner := signUp(t, "owner")
	name := func(id, full string) {
		t.Helper()
		if _, err := b.adm.Exec(ctx, `update account.profiles set full_name=$2 where id=$1::uuid`, id, full); err != nil {
			t.Fatal(err)
		}
	}
	name(anaID, "  Ana   Rahman Chowdhury ")
	name(benID, "MD. Rahim Uddin")

	g := mkgarage(t, b.adm, 40)
	n := 0
	// booked makes a booking of the past in this state.
	booked := func(userID, status, paid string) string {
		t.Helper()
		n++
		made, err := b.s.Create(ctx, userID, fmt.Sprint("review-", n), booking.NewBooking{GarageID: g, Start: at(10, 0), End: at(11, 0)})
		if err != nil {
			t.Fatal(err)
		}
		b.change(made.ID, fmt.Sprintf(`status='%s', payment_status='%s', start_time=start_time-interval '40 days',
			end_time=end_time-interval '40 days', payment_deadline=payment_deadline-interval '40 days'`, status, paid))
		return made.ID
	}
	review := func(token, booking, body string) (int, map[string]any, string) {
		t.Helper()
		for _, k := range rdb.Keys(ctx, "rl:review:write:*").Val() {
			rdb.Del(ctx, k)
		}
		return send(token, "POST", "/v1/bookings/"+booking+"/review", body)
	}
	rating := func(t *testing.T, want string) {
		t.Helper()
		if got := one[string](t, b.adm, `select avg_rating||'/'||review_count from garage.garages where id=$1::uuid`, g); got != want {
			t.Errorf("rating is %s, want %s", got, want)
		}
	}
	list := func(after string) (r garage.Reviews, text string) {
		t.Helper()
		code, _, text := send("", "GET", "/v1/garages/"+g+"/reviews?after="+after, "")
		want(code, 200, text)
		json.Unmarshal([]byte(text), &r)
		return r, text
	}

	t.Run("no reviews", func(t *testing.T) {
		r, text := list("")
		if r.ReviewCount != 0 || r.AvgRating != 0 || r.More || !strings.Contains(text, `"reviews":[]`) {
			t.Error(text)
		}
	})

	t.Run("only a paid, completed booking", func(t *testing.T) {
		for _, state := range [][2]string{{"completed", "pending"}, {"completed", "refunded"}, {"confirmed", "paid"}, {"in_progress", "paid"},
			{"cancelled", "paid"}, {"cancelled", "pending"}, {"expired", "pending"}, {"pending_payment", "pending"}} {
			code, m, text := review(ana, booked(anaID, state[0], state[1]), `{"rating":5}`)
			if want(code, 409, text); m["code"] != "not_reviewable" || m["message"] != "Review is available after paid booking completion" {
				t.Error(state, text)
			}
		}
		rating(t, "0.00/0")
	})

	first := booked(anaID, "completed", "paid")
	t.Run("only the customer of the booking", func(t *testing.T) {
		code, _, text := review(ben, first, `{"rating":1}`)
		want(code, 404, text)
		code, _, text = review(owner, first, `{"rating":5}`)
		want(code, 403, text)
		code, _, text = review("", first, `{"rating":5}`)
		want(code, 401, text)
		for _, id := range []string{"00000000-0000-0000-0000-000000000000", "not-an-id"} {
			code, _, text = review(ana, id, `{"rating":5}`)
			want(code, 404, text)
		}
		rating(t, "0.00/0")
	})

	t.Run("what may be sent", func(t *testing.T) {
		for _, bad := range []string{`{}`, `{"rating":0}`, `{"rating":6}`, `{"rating":-1}`, `{"comment":"Good"}`} {
			code, m, text := review(ana, first, bad)
			if want(code, 422, text); m["message"] != "Select a rating between 1 and 5" {
				t.Error(bad, text)
			}
		}
		for _, bad := range []string{`{"rating":4.5}`, `{"rating":"5"}`, `{"rating":5,"user_id":"` + benID + `"}`, `{"rating":5,"garage_id":"` + g + `"}`,
			`{"rating":5,"comment":"` + strings.Repeat("ক", 1001) + `"}`} {
			code, _, text := review(ana, first, bad)
			want(code, 422, text)
		}
		rating(t, "0.00/0")
	})

	t.Run("a review is saved once", func(t *testing.T) {
		_, before, text := b.get(ana, "/v1/bookings/"+first)
		if before["id"] != first || before["review_rating"] != nil || before["review_comment"] != nil {
			t.Error("before the review:", text)
		}
		code, _, text := review(ana, first, `{"rating":4,"comment":"  Easy to find.\nKind guard. "}`)
		want(code, 204, text)
		rating(t, "4.00/1")
		code, m, text := review(ana, first, `{"rating":1}`)
		if want(code, 409, text); m["code"] != "already_reviewed" || m["message"] != "You have already reviewed this booking" {
			t.Error(text)
		}
		rating(t, "4.00/1")

		// The booking knows, alone and in the list, where two completed ones cannot be reviewed.
		_, one, text := b.get(ana, "/v1/bookings/"+first)
		if one["review_rating"] != 4.0 || one["review_comment"] != "Easy to find.\nKind guard." {
			t.Error(text)
		}
		if _, _, text = b.get(ana, "/v1/bookings?status=completed"); strings.Count(text, `"review_rating":4`) != 1 || strings.Count(text, `"review_rating":null`) != 2 {
			t.Error(text)
		}
	})

	t.Run("many taps at once save one", func(t *testing.T) {
		id := booked(benID, "completed", "paid")
		codes := make(chan int, 6)
		for range 6 {
			go func() {
				code, _, _ := send(ben, "POST", "/v1/bookings/"+id+"/review", `{"rating":1,"comment":" "}`)
				codes <- code
			}()
		}
		got := map[int]int{}
		for range 6 {
			got[<-codes]++
		}
		if got[204] != 1 || got[409] != 5 {
			t.Error(got)
		}
		rating(t, "2.50/2")
	})

	t.Run("everybody can read them, without surnames", func(t *testing.T) {
		r, text := list("")
		if r.AvgRating != 2.5 || r.ReviewCount != 2 || r.GarageName != "Abir Home" || len(r.Reviews) != 2 {
			t.Fatal(text)
		}
		if r.Reviews[0].FirstName != "MD. Rahim" || r.Reviews[0].Comment != nil || r.Reviews[1].FirstName != "Ana" || *r.Reviews[1].Comment != "Easy to find.\nKind guard." {
			t.Error(text)
		}
		for _, secret := range []string{"Rahman", "Uddin", anaID, benID, first} {
			if strings.Contains(text, secret) {
				t.Error("shows", secret)
			}
		}
		for _, id := range []string{"00000000-0000-0000-0000-000000000000", "not-an-id"} {
			code, _, text := send("", "GET", "/v1/garages/"+id+"/reviews", "")
			want(code, 404, text)
		}
	})

	t.Run("deleting one counts again", func(t *testing.T) {
		if _, err := b.adm.Exec(ctx, `delete from garage.reviews where user_id=$1::uuid`, benID); err != nil {
			t.Fatal(err)
		}
		rating(t, "4.00/1")
	})

	t.Run("in pages, newest first", func(t *testing.T) {
		start := time.Now()
		for i := range garage.ReviewPageSize + 2 {
			id := booked(benID, "completed", "paid")
			// Pairs with the same time, which the border of a page must not lose or repeat.
			if _, err := b.adm.Exec(ctx, `insert into garage.reviews (booking_id, garage_id, user_id, rating, created_at) values ($1::uuid, $2::uuid, $3::uuid, 5, $4)`,
				id, g, benID, start.Add(-time.Duration(i/2+1)*time.Hour)); err != nil {
				t.Fatal(err)
			}
		}
		page1, text := list("")
		if len(page1.Reviews) != garage.ReviewPageSize {
			t.Fatal(text)
		}
		page2, _ := list(page1.Reviews[len(page1.Reviews)-1].ID)
		seen := map[string]bool{}
		var last time.Time
		for i, r := range append(page1.Reviews, page2.Reviews...) {
			if seen[r.ID] || i > 0 && r.CreatedAt.After(last) {
				t.Error("repeated or out of order at", i)
			}
			seen[r.ID], last = true, r.CreatedAt
		}
		if !page1.More || page2.More || len(seen) != garage.ReviewPageSize+3 || page1.ReviewCount != len(seen) {
			t.Error(page1.More, page2.More, len(seen), page1.ReviewCount)
		}
	})
}
