package tests

import (
	"errors"
	"testing"
	"time"

	"parkinglagbe/internal/booking"
)

// PL002 and PL008, which TestAll does not reach.
func TestClosedGarageAndForeignVehicle(t *testing.T) {
	adm, svc := open(t, "postgres"), open(t, "svc_booking")
	s := &booking.Store{DB: svc, Hold: 15 * time.Minute}
	u, other := user(t, adm, "user"), user(t, adm, "user")
	g := mkgarage(t, adm, 1)
	vehicle := func(owner, plate string) *string {
		id := one[string](t, adm, `insert into account.vehicles(user_id,vehicle_type,registration_number)
			values($1::uuid,'car',$2) returning id::text`, owner, plate)
		return &id
	}
	book := func(key string, v *string) error {
		_, err := s.Create(ctx, u, g+key, booking.NewBooking{GarageID: g, VehicleID: v, Start: at(10, 0), End: at(11, 0)})
		return err
	}
	if err := book("theirs", vehicle(other, "A")); booking.Code(err) != "PL008" {
		t.Fatalf("someone else's vehicle: %v", err)
	}
	if err := book("mine", vehicle(u, "B")); err != nil {
		t.Fatalf("own vehicle: %v", err)
	}

	for _, set := range []string{"is_active=false", "is_active=true, is_suspended=true"} {
		if _, err := adm.Exec(ctx, `update garage.garages set `+set+` where id=$1::uuid`, g); err != nil {
			t.Fatal(err)
		}
		// The service does not even see the garage.
		if err := book(set, nil); !errors.Is(err, booking.ErrNotFound) {
			t.Fatalf("%s, through the service: %v", set, err)
		}
		// Code that skips the view is stopped by the trigger.
		_, err := svc.Exec(ctx, `insert into booking.bookings(user_id,garage_id,start_time,end_time,hourly_rate,
			billable_hours,total_price,payment_deadline,idempotency_key)
			values($1::uuid,$2::uuid,$3::timestamptz,$4::timestamptz,45,1,45,now()+interval '15 min',$5)`,
			u, g, at(12, 0), at(13, 0), g+set+"direct")
		if booking.Code(err) != "PL002" {
			t.Fatalf("%s, direct insert: %v", set, err)
		}
	}
}
