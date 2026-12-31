package tests

import (
	"encoding/json"
	"fmt"
	"io"
	"math/rand/v2"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"regexp"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"

	"parkinglagbe/internal/booking"
	"parkinglagbe/internal/garage"
)

type params map[string]any

// finder calls the public endpoints as a guest would, with the service's own database login.
type finder struct {
	*testing.T
	h        http.Handler
	adm      *pgxpool.Pool
	owner    string
	lat, lng float64
}

// newFinder works at a random spot in the north-west, so that nothing else is near. Its
// garages are removed afterwards.
func newFinder(t *testing.T, rdb *redis.Client, g garage.Google) finder {
	adm := open(t, "postgres")
	nobody := func(http.Handler) http.Handler { return http.NotFoundHandler() }
	f := finder{t, garage.Routes(&garage.Store{DB: open(t, "svc_garage")}, nobody, rdb, g), adm, user(t, adm, "owner"),
		25.2 + rand.Float64()*0.4, 88.7 + rand.Float64()*0.5}
	t.Cleanup(func() { f.clean() })
	return f
}

func (f finder) clean() {
	for _, q := range []string{
		`delete from booking.booking_status_history where booking_id in (select b.id from booking.bookings b join garage.garages g on g.id = b.garage_id where g.owner_id = $1::uuid)`,
		`delete from booking.bookings where garage_id in (select id from garage.garages where owner_id = $1::uuid)`,
		`delete from garage.garages where owner_id = $1::uuid`,
	} {
		if _, err := f.adm.Exec(ctx, q, f.owner); err != nil {
			f.Error("clean up:", err)
		}
	}
}

// add makes a garage so many metres to the north.
func (f finder) add(name string, north float64, change params) string {
	f.Helper()
	c := params{"price": 50, "spaces": 2, "vehicle": "car", "open": "06:00", "close": "24:00", "area": "Test area", "rating": 0, "reviews": 0}
	for k, v := range change {
		c[k] = v
	}
	return one[string](f.T, f.adm, `
		insert into garage.garages (owner_id, name, address, district, area, latitude, longitude, price_per_hour, total_spaces, vehicle_type, open_time, close_time, avg_rating, review_count)
		values ($1::uuid, $2::text, '1', 'Rangpur', $3::text, $4::float8, $5::float8, $6::int, $7::int, $8::text, $9::text::time, $10::text::time, $11::int, $12::int) returning id::text`,
		f.owner, name, c["area"], f.lat+north/110_800, f.lng, c["price"], c["spaces"], c["vehicle"], c["open"], c["close"], c["rating"], c["reviews"])
}

func (f finder) get(path string, change params) (int, string) {
	q := url.Values{}
	for k, v := range change {
		q.Set(k, fmt.Sprint(v))
	}
	w := httptest.NewRecorder()
	f.h.ServeHTTP(w, httptest.NewRequest("GET", path+"?"+q.Encode(), nil))
	return w.Code, w.Body.String()
}

func (f finder) with(change params) params {
	p := params{"lat": f.lat, "lng": f.lng, "from": at(10, 0).Format(time.RFC3339), "to": at(12, 0).Format(time.RFC3339)}
	for k, v := range change {
		p[k] = v
	}
	return p
}

func (f finder) search(change params) (r garage.Results) {
	f.Helper()
	code, body := f.get("/v1/garages/search", f.with(change))
	if err := json.Unmarshal([]byte(body), &r); err != nil || code != 200 || r.Garages == nil || r.Picks == nil {
		f.Fatal(code, body)
	}
	return r
}

func names(gs []garage.Found) (out string) {
	for _, g := range gs {
		out += g.Name + " "
	}
	return strings.TrimSpace(out)
}

// No Redis: these tests change garages and must see it at once. It also proves that search works without it.
func deadRedis() *redis.Client {
	return redis.NewClient(&redis.Options{Addr: "localhost:1", MaxRetries: -1, DialerRetries: 1, ContextTimeoutEnabled: true})
}

func TestSearch(t *testing.T) {
	f := newFinder(t, deadRedis(), garage.Google{})
	near := f.add("near", 300, params{"price": 80, "rating": 3, "reviews": 40})
	full := f.add("full", 100, params{"price": 10, "spaces": 1, "rating": 5, "reviews": 90})
	f.add("cheap", 2500, params{"price": 20})
	f.add("loved", 1500, params{"price": 60, "rating": 5, "reviews": 30})
	f.add("far", 7000, nil)
	f.add("suv", 200, params{"vehicle": "suv"})
	f.add("evening", 200, params{"open": "11:00"})
	closed, suspended := f.add("closed", 200, nil), f.add("suspended", 200, nil)
	f.adm.Exec(ctx, `update garage.garages set is_active = false where id = $1::uuid`, closed)
	f.adm.Exec(ctx, `update garage.garages set is_suspended = true where id = $1::uuid`, suspended)
	bookings := &booking.Store{DB: open(t, "svc_booking"), Hold: 15 * time.Minute}
	driver := user(t, f.adm, "user")
	book := func(g string, from, to int) {
		t.Helper()
		if _, err := bookings.Create(ctx, driver, fmt.Sprint(g, from), booking.NewBooking{GarageID: g, Start: at(from, 0), End: at(to, 0)}); err != nil {
			t.Fatal(err)
		}
	}
	book(full, 11, 13)
	// Two that follow each other use one space, not two.
	book(near, 10, 11)
	book(near, 11, 12)

	t.Run("who is listed, and what about them", func(t *testing.T) {
		r := f.search(nil)
		if names(r.Garages) != "full near loved cheap" || r.Total != 4 {
			t.Fatal(names(r.Garages), r.Total)
		}
		if g := r.Garages[0]; g.SpacesLeft != 0 {
			t.Error("a full garage says", g.SpacesLeft)
		}
		g := r.Garages[1]
		if g.SpacesLeft != 1 || g.PricePerHour != "80.00" || g.TotalPrice != "160.00" || g.DistanceM < 285 || g.DistanceM > 315 || g.OpenTime != "06:00" || g.CloseTime != "24:00" {
			t.Errorf("%+v", g)
		}
	})
	t.Run("filters and order", func(t *testing.T) {
		amenity := one[string](t, f.adm, `with a as (select id from garage.amenities where name = 'CCTV')
			insert into garage.garage_amenities select $1::uuid, id from a returning amenity_id::text`, near)
		other := one[string](t, f.adm, `select id::text from garage.amenities where name = 'Lighting'`)
		later := params{"from": at(12, 0).Format(time.RFC3339), "to": at(14, 0).Format(time.RFC3339)}
		for want, change := range map[string]params{
			"near loved cheap":              {"available": true},
			"full cheap loved near":         {"sort": "price"},
			"full loved near cheap":         {"sort": "rating"},
			"full loved cheap":              {"max_price": "60"},
			"near":                          {"amenities": amenity},
			"":                              {"amenities": amenity + "," + strings.ToUpper(other)},
			"suv":                           {"vehicle": "suv"},
			"full near":                     {"radius": 1000},
			"full near loved cheap far":     {"radius": 9000},
			"full evening near loved cheap": later,
			"cheap loved near full":         {"near_lat": f.lat + 0.03, "near_lng": f.lng},
			"full near loved cheap ":        {"lat": f.lat + 0.00001},
		} {
			if got := names(f.search(change).Garages); got != strings.TrimSpace(want) {
				t.Errorf("%v: %q, want %q", change, got, want)
			}
		}
	})
	t.Run("recommendations", func(t *testing.T) {
		got := map[string]string{}
		for _, p := range f.search(nil).Picks {
			for _, why := range p.For {
				got[why] = p.Garage.Name
			}
		}
		// The full garage is nearest, cheapest and best rated, and must not be any of them here.
		if got["nearest"] != "near" || got["cheapest"] != "cheap" || got["best_rated"] != "loved" || got["best_match"] == "" || got["best_match"] == "full" || len(got) != 4 {
			t.Error(got)
		}
		// Equal prices, and nobody has a review.
		g := newFinder(t, deadRedis(), garage.Google{})
		if r := g.search(nil); r.Total != 0 || len(r.Picks) != 0 {
			t.Error("nothing is here:", r)
		}
		g.add("bb", 900, nil)
		g.add("aa", 400, nil)
		picks := g.search(params{"sort": "rating"}).Picks
		if len(picks) != 1 || picks[0].Garage.Name != "aa" || strings.Join(picks[0].For, " ") != "best_match nearest cheapest" {
			t.Error(picks)
		}
	})
	t.Run("what is refused", func(t *testing.T) {
		clock := func(h, m int) string { return at(h, m).Format(time.RFC3339) }
		for _, c := range []struct {
			change  params
			message string
		}{
			{params{"lat": 90.4, "lng": 23.8}, "Select a location in Bangladesh"},
			{params{"lat": "NaN"}, "Select a location in Bangladesh"},
			{params{"lat": ""}, "Select a location in Bangladesh"},
			{params{"near_lat": 23.8}, "Select a location in Bangladesh"},
			{params{"radius": 26000}, "Choose a distance between 200 m and 25 km"},
			{params{"radius": "NaN"}, "Choose a distance between 200 m and 25 km"},
			{params{"radius": -1}, "Choose a distance between 200 m and 25 km"},
			{params{"from": ""}, "Choose a start and an end time"},
			{params{"from": "2026-12-31T10:00"}, "Choose a start and an end time"},
			{params{"from": clock(12, 0)}, "End time must be after start time"},
			{params{"from": time.Now().Add(-time.Hour).Format(time.RFC3339)}, "Start time must be in the future"},
			{params{"from": at(10, 0).AddDate(0, 0, 100).Format(time.RFC3339), "to": at(12, 0).AddDate(0, 0, 100).Format(time.RFC3339)}, "Choose a day in the next 90 days"},
			{params{"to": at(1, 0).AddDate(0, 0, 1).Format(time.RFC3339)}, "Choose a start and an end on the same day"},
			{params{"vehicle": "truck"}, "Choose a vehicle type"},
			{params{"max_price": "-5"}, "Enter a valid hourly price"},
			{params{"max_price": "1e3"}, "Enter a valid hourly price"},
			{params{"amenities": "x' or 1=1"}, "Choose the amenities from the list"},
			{params{"available": "maybe"}, "Check the details and try again"},
			{params{"sort": "price; drop table"}, "Choose how to sort the garages"},
		} {
			code, body := f.get("/v1/garages/search", f.with(c.change))
			if code != 422 || !strings.Contains(body, c.message) {
				t.Errorf("%v: %d %s", c.change, code, body)
			}
		}
		// Midnight is still the same day.
		if r := f.search(params{"from": clock(22, 0), "to": at(0, 0).AddDate(0, 0, 1).Format(time.RFC3339)}); r.Total != 5 {
			t.Error(names(r.Garages))
		}
	})
	t.Run("details", func(t *testing.T) {
		details := func(id string, change params) (int, garage.Details, string) {
			var d garage.Details
			code, body := f.get("/v1/garages/"+id, f.with(change))
			json.Unmarshal([]byte(body), &d)
			return code, d, body
		}
		code, d, body := details(near, nil)
		if code != 200 || d.Name != "near" || d.SpacesLeft != 1 || d.TotalSpaces != 2 || !d.IsOpen || d.TotalPrice != "160.00" || !slices.Equal(d.Amenities, []string{"CCTV"}) {
			t.Error(code, body)
		}
		if strings.Contains(body, "owner") || strings.Contains(body, "suspended") {
			t.Error("says too much:", body)
		}
		if _, d, body := details(near, params{"from": at(4, 0).Format(time.RFC3339), "to": at(7, 0).Format(time.RFC3339)}); d.IsOpen {
			t.Error("open before it opens:", body)
		}
		if _, d, _ := details(full, nil); d.SpacesLeft != 0 {
			t.Error(d.SpacesLeft)
		}
		for _, id := range []string{closed, suspended, "not-an-id", "00000000-0000-0000-0000-000000000000"} {
			if code, _, body := details(id, nil); code != 404 {
				t.Error(id, code, body)
			}
		}
		if code, _, _ := details(near, params{"to": ""}); code != 422 {
			t.Error(code)
		}
	})
}

func TestSearchCache(t *testing.T) {
	rdb := testRedis()
	keys := func() []string { return rdb.Keys(ctx, "search:*").Val() }
	for _, k := range keys() {
		rdb.Del(ctx, k)
	}
	f := newFinder(t, rdb, garage.Google{})
	id := f.add("first", 100, nil)
	f.search(nil)
	f.adm.Exec(ctx, `update garage.garages set name = 'second' where id = $1::uuid`, id)
	if got := names(f.search(params{"lat": f.lat + 0.000001}).Garages); got != "first" {
		t.Error("not cached:", got)
	}
	if got := names(f.search(params{"max_price": "500"}).Garages); got != "second" {
		t.Error("another filter got the same answer:", got)
	}
	ks := keys()
	if len(ks) != 2 {
		t.Fatal(ks)
	}
	for _, k := range ks {
		if d := rdb.TTL(ctx, k).Val(); d < time.Second || d > 30*time.Second {
			t.Error("kept for", d)
		}
		if !regexp.MustCompile(`^search:[0-9a-f]{64}$`).MatchString(k) {
			t.Error("the key says where someone is:", k)
		}
	}
	rdb.Del(ctx, ks...)
	if got := names(f.search(nil).Garages); got != "second" {
		t.Error(got)
	}
}

func TestSearchAmongThousands(t *testing.T) {
	f := newFinder(t, deadRedis(), garage.Google{})
	if _, err := f.adm.Exec(ctx, `
		insert into garage.garages (owner_id, name, address, district, area, latitude, longitude, price_per_hour, total_spaces, vehicle_type, open_time, close_time)
		select $1::uuid, 'Generated ' || i, '1', 'Rangpur', 'Generated', $2::float8 + (random() - 0.5) * 0.9, $3::float8 + (random() - 0.5), 20 + i % 80, 1 + i % 9,
		       (array['car','car','car','suv','motorcycle'])[1 + i % 5], '06:00', '24:00'
		from generate_series(1, 5000) i`, f.owner, f.lat, f.lng); err != nil {
		t.Fatal(err)
	}
	if _, err := f.adm.Exec(ctx, `insert into garage.garage_amenities select g.id, a.id from garage.garages g, garage.amenities a where g.owner_id = $1::uuid and a.name < 'E'`, f.owner); err != nil {
		t.Fatal(err)
	}
	if _, err := f.adm.Exec(ctx, `analyze garage.garages`); err != nil {
		t.Fatal(err)
	}
	q, err := os.ReadFile("../internal/garage/search.sql")
	if err != nil {
		t.Fatal(err)
	}
	rows, err := open(t, "svc_garage").Query(ctx, "explain analyze "+string(q), f.lng, f.lat, 5000.0, at(10, 0), at(12, 0), "car", nil, []string{}, f.lng, f.lat, true)
	if err != nil {
		t.Fatal(err)
	}
	plan := ""
	for rows.Next() {
		var line string
		rows.Scan(&line)
		plan += line + "\n"
	}
	if rows.Err() != nil || !strings.Contains(plan, "Index Scan using garages_geog_idx") && !strings.Contains(plan, "Bitmap Index Scan on garages_geog_idx") {
		t.Error("the geographic index is not used:", rows.Err())
	}
	t.Log(plan)
	for _, radius := range []int{5000, 25000} {
		start := time.Now()
		r := f.search(params{"radius": radius})
		took := time.Since(start)
		t.Logf("%d m: %d garages in %v", radius, r.Total, took)
		if r.Total == 0 || len(r.Garages) > 100 || took > time.Second {
			t.Error("too slow, too many or none")
		}
	}
}

func TestPlaces(t *testing.T) {
	const session = "3f0e8f52-6b0f-4c3e-9f0c-0d3c6a2b1a10"
	asked := []string{}
	status := 200
	google := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		body, _ := io.ReadAll(r.Body)
		asked = append(asked, r.Method+" "+r.URL.String()+" "+r.Header.Get("X-Goog-FieldMask")+" "+string(body))
		if r.Header.Get("X-Goog-Api-Key") != "test-key" {
			t.Error("no key")
		}
		w.WriteHeader(status)
		if r.Method == "POST" {
			io.WriteString(w, `{"suggestions":[{"placePrediction":{"placeId":"ChIJabc_-1","structuredFormat":{"mainText":{"text":"Hatirjheel"},"secondaryText":{"text":"Dhaka"}}}},{"queryPrediction":{}}]}`)
		} else if strings.Contains(r.URL.Path, "Abroad") {
			io.WriteString(w, `{"location":{"latitude":28.6,"longitude":77.2}}`)
		} else {
			io.WriteString(w, `{"location":{"latitude":23.75,"longitude":90.41}}`)
		}
	}))
	defer google.Close()
	rdb := testRedis()
	for _, k := range rdb.Keys(ctx, "rl:*").Val() {
		rdb.Del(ctx, k)
	}
	f := newFinder(t, rdb, garage.Google{Key: "test-key", Base: google.URL})
	unique := fmt.Sprint("Zz", rand.Int64())
	f.add(unique+" Home 100%", 100, params{"area": unique + " Para"})
	f.add(unique+"_Tower", 300, params{"area": unique + " Para"})
	hidden := f.add(unique+" Hidden", 300, params{"area": unique + " Hidden area"})
	f.adm.Exec(ctx, `update garage.garages set is_suspended = true where id = $1::uuid`, hidden)
	find := func(f finder, text string) (m garage.Matches) {
		t.Helper()
		code, body := f.get("/v1/places", params{"q": text, "session": session})
		if err := json.Unmarshal([]byte(body), &m); err != nil || code != 200 {
			t.Fatal(code, body)
		}
		return m
	}

	m := find(f, " "+strings.ToLower(unique)+" ")
	if len(m.Garages) != 2 || len(m.Areas) != 1 || m.Areas[0].Garages != 2 || m.Areas[0].Latitude < f.lat || m.Areas[0].Latitude > f.lat+0.01 {
		t.Errorf("%+v", m)
	}
	for text, n := range map[string]int{"100%": 1, unique + "_": 1, unique + "%": 0} { // signs of `like` are plain text here
		if m := find(f, text); len(m.Garages) < n || n == 0 && len(m.Garages) > 0 {
			t.Error(text, m)
		}
	}
	if m := find(f, ""); len(m.Areas) == 0 || len(m.Garages) != 0 {
		t.Error("no areas to begin with:", m)
	}
	asked = nil
	find(f, unique)
	find(f, "qz")
	if len(asked) != 0 {
		t.Error("Google was asked without need:", asked)
	}
	m = find(f, "hatirjheel qqq")
	if len(m.Places) != 1 || m.Places[0] != (garage.Place{ID: "ChIJabc_-1", Name: "Hatirjheel", Detail: "Dhaka"}) || m.Incomplete {
		t.Error(m)
	}
	code, body := f.get("/v1/places/ChIJabc_-1", params{"session": session})
	if code != 200 || !strings.Contains(body, `"latitude":23.75`) {
		t.Error(code, body)
	}
	if len(asked) != 2 || !strings.Contains(asked[0], session) || !strings.Contains(asked[0], `"bd"`) || !strings.Contains(asked[1], "sessionToken="+session) || !strings.Contains(asked[1], " location ") {
		t.Error(asked)
	}
	if code, body := f.get("/v1/places/Abroad", params{"session": session}); code != 422 {
		t.Error(code, body)
	}
	asked = nil
	for path, p := range map[string]params{"/v1/places": {"q": "dhanmondi"}, "/v1/places/a.b": {"session": session}, "/v1/places/ChIJabc": {"session": "x"}} {
		if code, body := f.get(path, p); code != 422 {
			t.Error(path, code, body)
		}
	}
	if code, _ := f.get("/v1/places", params{"q": strings.Repeat("a", 81), "session": session}); code != 422 || len(asked) != 0 {
		t.Error(code, asked)
	}
	status = 429 // the quota is used up
	if m := find(f, "hatirjheel qqq"); !m.Incomplete || len(m.Places) != 0 {
		t.Error(m)
	}
	if code, body := f.get("/v1/places/ChIJabc_-1", params{"session": session}); code != 503 || !strings.Contains(body, "Choose an area instead") {
		t.Error(code, body)
	}
	if m := find(newFinder(t, rdb, garage.Google{}), "hatirjheel qqq"); !m.Incomplete {
		t.Error("without a key:", m)
	}
}
