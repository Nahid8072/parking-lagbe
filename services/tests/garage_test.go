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

// Real sign-ups, real tokens and the service's own database login.
func TestGarageService(t *testing.T) {
	url, _ := supabase(t)
	adm := open(t, "postgres")
	authn, err := auth.Middleware(ctx, url, "")
	if err != nil {
		t.Fatal(err)
	}
	rdb := testRedis()
	h := garage.Routes(&garage.Store{DB: open(t, "svc_garage")}, authn, rdb, garage.Google{})
	send, want := caller(t, h), wants(t)
	// Many more writes than one person may send in a minute.
	call := func(token, method, path, body string) (int, map[string]any, string) {
		t.Helper()
		for _, k := range rdb.Keys(ctx, "rl:garage:write:*").Val() {
			rdb.Del(ctx, k)
		}
		return send(token, method, path, body)
	}
	anaID, ana := signUp(t, "owner")
	benID, ben := signUp(t, "owner")
	customerID, customer := signUp(t, "user")

	const mine = "/v1/owner/garages"
	image := func(owner string) string {
		return owner + "/" + strings.ReplaceAll(one[string](t, adm, `select gen_random_uuid()::text`), "-", "") + ".webp"
	}
	var amenities []garage.Amenity
	code, _, b := call("", "GET", "/v1/amenities", "") // open to guests
	want(code, 200, b)
	if json.Unmarshal([]byte(b), &amenities); len(amenities) < 10 {
		t.Fatal(b)
	}
	// with is a complete form, with these changes. A nil takes the field out.
	with := func(changes map[string]any) string {
		form := map[string]any{
			"name": "  Abir   Home Parking ", "address": "445, Matikata", "division": "Dhaka", "district": "Dhaka", "area": "Matikata",
			"landmark": "Near local market", "postal_code": "1206", "latitude": 23.8203, "longitude": 90.3925,
			"price_per_hour": "45.50", "total_spaces": 2, "vehicle_type": "car", "open_time": "06:00", "close_time": "24:00",
			"description": "", "is_active": true, "amenity_ids": []string{amenities[0].ID, amenities[1].ID, amenities[0].ID}, "image_path": image(anaID),
		}
		for k, v := range changes {
			if form[k] = v; v == nil {
				delete(form, k)
			}
		}
		out, _ := json.Marshal(form)
		return string(out)
	}
	type m = map[string]any

	code, _, b = call(ana, "GET", mine, "")
	if want(code, 200, b); strings.TrimSpace(b) != "[]" {
		t.Error("empty list:", b)
	}
	first := with(nil)
	code, g, b := call(ana, "POST", mine, first)
	if want(code, 201, b); code != 201 {
		t.FailNow()
	}
	if g["name"] != "Abir Home Parking" || g["price_per_hour"] != "45.50" || g["close_time"] != "24:00" || g["open_time"] != "06:00" ||
		g["spaces_left"] != 2.0 || g["latitude"] != 23.8203 || g["is_active"] != true || len(g["amenity_ids"].([]any)) != 2 {
		t.Error(b)
	}
	id := g["id"].(string)
	path := mine + "/" + id

	t.Run("an empty description is null", func(t *testing.T) {
		if g["description"] != nil || !one[bool](t, adm, `select description is null from garage.garages where id=$1::uuid`, id) {
			t.Error(g["description"])
		}
		_, g, _ := call(ana, "PATCH", path, `{"description":" First line\nSecond line "}`)
		if g["description"] != "First line\nSecond line" {
			t.Error(g["description"])
		}
		if _, g, b = call(ana, "PATCH", path, `{"description":"  ","landmark":""}`); g["description"] != nil || g["landmark"] != nil || g["division"] != "Dhaka" {
			t.Error(b)
		}
	})

	t.Run("sending the same form again makes no second garage", func(t *testing.T) {
		code, again, b := call(ana, "POST", mine, first)
		if want(code, 201, b); again["id"] != id {
			t.Error("a second garage:", b)
		}
		if _, _, b := call(ana, "GET", mine, ""); strings.Count(b, `"owner_id"`) != 0 || strings.Count(b, `"price_per_hour"`) != 1 {
			t.Error(b)
		}
	})

	t.Run("who may do what", func(t *testing.T) {
		code, _, b := call("", "GET", mine, "")
		want(code, 401, b)
		for method, p := range map[string]string{"POST": mine, "GET": mine, "PATCH": path, "DELETE": path} {
			code, _, b := call(customer, method, p, with(m{"image_path": image(customerID)}))
			want(code, 403, b)
		}
		for method, body := range map[string]string{"GET": "", "PATCH": `{"name":"Stolen"}`, "DELETE": ""} {
			code, m, b := call(ben, method, path, body)
			if want(code, 404, b); m["code"] != "not_found" {
				t.Error(method, m)
			}
		}
		// Nor may Ben take it over by sending its photo as his own.
		code, _, b = call(ben, "POST", mine, first)
		want(code, 422, b)
		if _, _, b := call(ben, "GET", mine, ""); strings.TrimSpace(b) != "[]" {
			t.Error("Ben sees", b)
		}
		if _, g, _ := call(ana, "GET", path, ""); g["name"] != "Abir Home Parking" || g["is_active"] != true {
			t.Error(g)
		}
		for _, body := range []string{`{"owner_id":"` + benID + `"}`, `{"avg_rating":5}`, `{"is_suspended":false}`, `{"review_count":9}`} {
			code, _, b := call(ana, "PATCH", path, body)
			want(code, 422, b)
		}
		code, _, b = call(ana, "GET", mine+"/not-an-id", "")
		want(code, 404, b)
	})

	t.Run("images", func(t *testing.T) {
		good := image(anaID)
		for _, bad := range []string{image(benID), "", anaID + "/", anaID + "/../" + image(benID), anaID + "/a.webp", strings.TrimSuffix(good, "webp") + "svg",
			"https://evil.example/" + good, good + "\n", strings.Split(good, "/")[1]} {
			for method, p := range map[string]string{"POST": mine, "PATCH": path} {
				body := with(m{"image_path": bad})
				code, _, b := call(ana, method, p, body)
				want(code, 422, b)
			}
		}
		code, g, b := call(ana, "PATCH", path, `{"image_path":"`+good+`"}`)
		if want(code, 200, b); g["image_path"] != good {
			t.Error(b)
		}
		if n := one[int](t, adm, `select count(*)::int from garage.garage_images where garage_id=$1::uuid`, id); n != 1 {
			t.Error(n, "images")
		}
		if _, g, _ = call(ana, "PATCH", path, `{"name":"Abir Home"}`); g["image_path"] != good || len(g["amenity_ids"].([]any)) != 2 {
			t.Error("lost by another change:", g)
		}
		if _, g, _ = call(ana, "PATCH", path, `{"amenity_ids":[]}`); len(g["amenity_ids"].([]any)) != 0 {
			t.Error(g)
		}
	})

	t.Run("checks, in the words of PRD 26.2", func(t *testing.T) {
		const name, cost, spaces, place, hours = "Enter a garage name", "Enter a valid hourly price", "Enter at least one parking space", "Select the garage location", "Check opening and closing times"
		for _, c := range []struct {
			change  m
			message string
		}{
			{m{"name": nil}, name}, {m{"name": " "}, name}, {m{"name": strings.Repeat("x", 121)}, name},
			{m{"price_per_hour": "0"}, cost}, {m{"price_per_hour": "0.00"}, cost}, {m{"price_per_hour": "-5"}, cost}, {m{"price_per_hour": "1e3"}, cost},
			{m{"price_per_hour": "45.505"}, cost}, {m{"price_per_hour": "100000"}, cost}, {m{"price_per_hour": nil}, cost},
			{m{"total_spaces": 0}, spaces}, {m{"total_spaces": nil}, spaces},
			{m{"latitude": nil}, place}, {m{"latitude": nil, "longitude": nil}, place},
			{m{"latitude": 90.39, "longitude": 23.82}, "Select a location in Bangladesh"},
			{m{"open_time": "24:00"}, hours}, {m{"close_time": "06:00"}, hours}, {m{"close_time": "05:00"}, hours}, {m{"close_time": "24:30"}, hours}, {m{"close_time": nil}, hours},
			{m{"district": ""}, "Choose a district"}, {m{"vehicle_type": "tank"}, "Choose a vehicle type"}, {m{"image_path": nil}, "Add a photo of the garage"},
			{m{"postal_code": "12"}, "A postal code has 4 digits"}, {m{"description": strings.Repeat("x", 1001)}, "A description can have up to 1000 characters"},
			{m{"amenity_ids": []string{benID}}, "Choose the amenities from the list"}, {m{"amenity_ids": []string{"x"}}, "Choose the amenities from the list"},
			{m{"price_per_hour": 45}, "Check the details and try again"}, // money is text
		} {
			code, got, b := call(ana, "POST", mine, with(c.change))
			if want(code, 422, b); got["message"] != c.message {
				t.Errorf("%v: %v, want %q", c.change, got["message"], c.message)
			}
		}
		// Only one of the two times is sent. The other one is in the table.
		code, got, b := call(ana, "PATCH", path, `{"close_time":"05:30"}`)
		if want(code, 422, b); got["message"] != hours {
			t.Error(b)
		}
		if n := one[int](t, adm, `select count(*)::int from garage.garages where owner_id=$1::uuid`, anaID); n != 1 {
			t.Error("a refused form left a garage behind:", n)
		}
	})

	bookings := &booking.Store{DB: open(t, "svc_booking"), Hold: 15 * time.Minute}
	book := func(key string) error {
		_, err := bookings.Create(ctx, customerID, id+key, booking.NewBooking{GarageID: id, Start: at(10, 0), End: at(11, 0)})
		return err
	}
	t.Run("capacity cannot go below existing bookings", func(t *testing.T) {
		for i := range 2 {
			if err := book(fmt.Sprint(i)); err != nil {
				t.Fatal(err)
			}
		}
		code, got, b := call(ana, "PATCH", path, `{"total_spaces":1,"name":"Must not be saved"}`)
		if want(code, 409, b); got["code"] != "capacity_in_use" || !strings.Contains(got["message"].(string), "bookings") {
			t.Error(b)
		}
		if _, g, _ := call(ana, "GET", path, ""); g["total_spaces"] != 2.0 || g["name"] != "Abir Home" {
			t.Error(g)
		}
		code, _, b = call(ana, "PATCH", path, `{"total_spaces":3}`)
		want(code, 200, b)
		code, _, b = call(ana, "PATCH", path, `{"total_spaces":2}`)
		want(code, 200, b)
	})

	t.Run("close, reopen and delete", func(t *testing.T) {
		code, g, b := call(ana, "PATCH", path, `{"is_active":false}`)
		if want(code, 200, b); g["is_active"] != false {
			t.Error(b)
		}
		call(ana, "PATCH", path, `{"total_spaces":3}`)
		if err := book("closed"); err == nil {
			t.Error("a closed garage was booked")
		}
		if code, g, b = call(ana, "PATCH", path, `{"is_active":true}`); g["is_active"] != true {
			t.Error(code, b)
		}
		if err := book("reopened"); err != nil {
			t.Error(err)
		}
		code, _, b = call(ana, "DELETE", path, "")
		want(code, 204, b)
		if _, g, _ = call(ana, "GET", path, ""); g["is_active"] != false || g["name"] != "Abir Home" {
			t.Error(g)
		}
		if n := one[int](t, adm, `select count(*)::int from booking.bookings where garage_id=$1::uuid and status='pending_payment'`, id); n != 3 {
			t.Error(n, "bookings, want 3")
		}
	})

	t.Run("spaces left counts what is in use now", func(t *testing.T) {
		tx, err := adm.Begin(ctx)
		if err != nil {
			t.Fatal(err)
		}
		for _, q := range []string{`alter table booking.bookings disable trigger user`,
			`update booking.bookings set start_time=now()-interval '1h', payment_deadline=now()-interval '1h', end_time=now()+interval '1h', status='in_progress', payment_status='paid'
			 where id in (select id from booking.bookings where garage_id='` + id + `' limit 1)`,
			`alter table booking.bookings enable trigger user`} {
			if _, err := tx.Exec(ctx, q); err != nil {
				t.Fatal(err)
			}
		}
		if err := tx.Commit(ctx); err != nil {
			t.Fatal(err)
		}
		if _, g, b := call(ana, "GET", path, ""); g["spaces_left"] != 2.0 || g["total_spaces"] != 3.0 {
			t.Error(b)
		}
	})
}
