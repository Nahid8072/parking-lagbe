package tests

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"parkinglagbe/internal/account"
	"parkinglagbe/internal/auth"
	"parkinglagbe/internal/booking"
	"parkinglagbe/internal/platform"
)

// caller sends requests to a service as the person with this token.
func caller(t *testing.T, h http.Handler) func(token, method, path, body string) (int, map[string]any, string) {
	return func(token, method, path, body string) (int, map[string]any, string) {
		t.Helper()
		r := httptest.NewRequest(method, path, strings.NewReader(body))
		if token != "" {
			r.Header.Set("Authorization", "Bearer "+token)
		}
		w := httptest.NewRecorder()
		h.ServeHTTP(w, r)
		m := map[string]any{}
		json.Unmarshal(w.Body.Bytes(), &m)
		return w.Code, m, w.Body.String()
	}
}

func wants(t *testing.T) func(got, status int, body string) {
	return func(got, status int, body string) {
		t.Helper()
		if got != status {
			t.Errorf("status %d, want %d: %s", got, status, body)
		}
	}
}

// Real sign-ups, real tokens and the service's own database login.
func TestAccountService(t *testing.T) {
	url, _ := supabase(t)
	adm := open(t, "postgres")
	authn, err := auth.Middleware(ctx, url, "")
	if err != nil {
		t.Fatal(err)
	}
	h := account.Routes(&account.Store{DB: open(t, "svc_account")}, authn, testRedis())
	call, want := caller(t, h), wants(t)
	anaID, ana := signUp(t, "user")
	benID, ben := signUp(t, "user")
	ownerID, owner := signUp(t, "owner")

	t.Run("profile", func(t *testing.T) {
		code, _, b := call("", "GET", "/v1/me", "")
		want(code, 401, b)
		code, m, b := call(ana, "GET", "/v1/me", "")
		if want(code, 200, b); m["id"] != anaID || m["role"] != "user" || m["phone"] != nil {
			t.Error(m)
		}
		code, m, b = call(ana, "PATCH", "/v1/me", `{"full_name":"  Ana   Begum ","phone":"01712-345 678"}`)
		if want(code, 200, b); m["full_name"] != "Ana Begum" || m["phone"] != "+8801712345678" {
			t.Error(m)
		}
		// A field that is left out stays. An empty phone clears it.
		if _, m, _ = call(ana, "PATCH", "/v1/me", `{"full_name":"Ana"}`); m["phone"] != "+8801712345678" {
			t.Error(m)
		}
		if _, m, _ = call(ana, "PATCH", "/v1/me", `{"phone":""}`); m["phone"] != nil || m["full_name"] != "Ana" {
			t.Error(m)
		}
		for _, bad := range []string{`{"full_name":" "}`, `{"phone":"12345"}`, `{"full_name":"a\u0000b"}`,
			`{"full_name":"` + strings.Repeat("x", 121) + `"}`, `nonsense`} {
			code, _, b := call(ana, "PATCH", "/v1/me", bad)
			want(code, 422, b)
		}
		if _, m, _ = call(ben, "GET", "/v1/me", ""); m["id"] != benID || m["full_name"] != "Test user" {
			t.Error("another profile changed", m)
		}
	})

	t.Run("role cannot be changed", func(t *testing.T) {
		for _, body := range []string{`{"role":"owner"}`, `{"full_name":"Boss","role":"admin"}`, `{"is_active":true}`, `{"id":"` + ownerID + `"}`} {
			code, _, b := call(ana, "PATCH", "/v1/me", body)
			want(code, 422, b)
		}
		if r := one[string](t, adm, `select role || ' ' || full_name from account.profiles where id=$1::uuid`, anaID); r != "user Ana" {
			t.Error(r)
		}
		// Even a mistake in the service could not do it.
		if _, err := open(t, "svc_account").Exec(ctx, `update account.profiles set role='admin' where id=$1::uuid`, anaID); booking.Code(err) != "42501" {
			t.Error("the service's login may change role:", err)
		}
	})

	t.Run("vehicles", func(t *testing.T) {
		code, _, b := call(ana, "GET", "/v1/vehicles", "")
		if want(code, 200, b); strings.TrimSpace(b) != "[]" {
			t.Error("empty list:", b)
		}
		code, v, b := call(ana, "POST", "/v1/vehicles", `{"vehicle_type":"car","registration_number":" dhaka metro-ga  12-3456 ","brand":"Toyota","color":""}`)
		if want(code, 201, b); v["registration_number"] != "DHAKA METRO-GA 12-3456" || v["brand"] != "Toyota" || v["color"] != nil {
			t.Fatal(v)
		}
		path := "/v1/vehicles/" + v["id"].(string)
		code, m, b := call(ana, "POST", "/v1/vehicles", `{"vehicle_type":"suv","registration_number":"Dhaka Metro-Ga 12-3456"}`)
		if want(code, 409, b); m["code"] != "vehicle_exists" {
			t.Error(m)
		}
		for _, bad := range []string{`{"vehicle_type":"car"}`, `{"registration_number":"X"}`, `{"vehicle_type":"tank","registration_number":"X"}`,
			`{"vehicle_type":"car","registration_number":"X","user_id":"` + benID + `"}`} {
			code, _, b := call(ana, "POST", "/v1/vehicles", bad)
			want(code, 422, b)
		}
		code, m, b = call(ana, "PATCH", path, `{"model":"Axio","brand":""}`)
		if want(code, 200, b); m["model"] != "Axio" || m["brand"] != nil || m["vehicle_type"] != "car" {
			t.Error(m)
		}

		// Ben cannot see, change or delete it, and learns nothing about it.
		for method, body := range map[string]string{"GET": "", "PATCH": `{"model":"Stolen"}`, "DELETE": ""} {
			code, m, b := call(ben, method, path, body)
			if want(code, 404, b); m["code"] != "not_found" {
				t.Error(method, m)
			}
		}
		if _, _, b := call(ben, "GET", "/v1/vehicles", ""); strings.TrimSpace(b) != "[]" {
			t.Error("Ben sees", b)
		}
		if _, m, _ := call(ana, "GET", path, ""); m["model"] != "Axio" {
			t.Error(m)
		}
		// The same number on another account is allowed: people share cars.
		code, _, b = call(ben, "POST", "/v1/vehicles", `{"vehicle_type":"car","registration_number":"DHAKA METRO-GA 12-3456"}`)
		want(code, 201, b)
		code, _, b = call(ana, "GET", "/v1/vehicles/not-an-id", "")
		want(code, 404, b)
		code, m, b = call(owner, "GET", "/v1/vehicles", "")
		if want(code, 403, b); m["message"] != "You do not have permission to access this page" {
			t.Error(m)
		}

		// A booking outlives the vehicle it was made with.
		id := v["id"].(string)
		s := &booking.Store{DB: open(t, "svc_booking"), Hold: 15 * time.Minute}
		bk, err := s.Create(ctx, anaID, "vehicle"+id, booking.NewBooking{GarageID: mkgarage(t, adm, 1), VehicleID: &id, Start: at(10, 0), End: at(11, 0)})
		if err != nil {
			t.Fatal(err)
		}
		code, _, b = call(ana, "DELETE", path, "")
		want(code, 204, b)
		if !one[bool](t, adm, `select vehicle_id is null from booking.bookings where id=$1::uuid`, bk.ID) {
			t.Error("the booking still points to the vehicle")
		}
		code, _, b = call(ana, "DELETE", path, "")
		want(code, 404, b)
	})

	t.Run("a customer is refused where an owner is needed", func(t *testing.T) {
		guarded := authn(auth.RequireRole("owner")(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(204) })))
		for token, status := range map[string]int{ana: 403, owner: 204, "": 401} {
			r := httptest.NewRequest("GET", "/", nil)
			r.Header.Set("Authorization", "Bearer "+token)
			w := httptest.NewRecorder()
			guarded.ServeHTTP(w, r)
			want(w.Code, status, w.Body.String())
			if status == 403 && !strings.Contains(w.Body.String(), platform.Forbidden.Message) {
				t.Error(w.Body)
			}
		}
	})
}
