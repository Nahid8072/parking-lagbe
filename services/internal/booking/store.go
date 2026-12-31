package booking

import (
	"context"
	"encoding/json"
	"errors"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"

	"parkinglagbe/internal/platform"
)

type Store struct {
	DB   *pgxpool.Pool
	Hold time.Duration // how long an unpaid booking keeps its space
	// OnlineOff is set when SSLCommerz has no keys. Then drivers can only pay at the garage.
	OnlineOff bool
}

type NewBooking struct {
	GarageID  string    `json:"garage_id"`
	VehicleID *string   `json:"vehicle_id"`
	Start     time.Time `json:"start_time"`
	End       time.Time `json:"end_time"`
	Method    string    `json:"payment_method"` // Online if it is left out
}

type Booking struct {
	ID              string    `json:"id"`
	GarageID        string    `json:"garage_id"`
	Start           time.Time `json:"start_time"`
	End             time.Time `json:"end_time"`
	BillableHours   string    `json:"billable_hours"`
	TotalPrice      string    `json:"total_price"` // decimal string, never a float
	Currency        string    `json:"currency"`
	Status          string    `json:"status"`
	PaymentStatus   string    `json:"payment_status"`
	PaymentDeadline time.Time `json:"payment_deadline"`
	PaymentMethod   string    `json:"payment_method"`
}

const columns = `id::text, garage_id::text, start_time, end_time, billable_hours::text,
	total_price::text, currency, status, payment_status, payment_deadline, payment_method`

var (
	ErrNotFound = platform.ErrNotFound
	// ErrKeyReused is a key that already made another booking. Answering with that one would
	// tell the customer that a time is booked which is not.
	ErrKeyReused = errors.New("the idempotency key belongs to another booking")
	// ErrTooLate is a booking of the caller that has started or is over.
	ErrTooLate = errors.New("the booking can no longer be cancelled")
)

// Create reserves a space. The database trigger does the locking and the capacity
// check, so no code path can skip them. The price comes from the database, never
// from the client. idemKey makes a retried tap return the first booking.
// A booking that is paid at the garage has nothing to wait for, so it is confirmed at once.
func (s *Store) Create(ctx context.Context, userID, idemKey string, n NewBooking) (Booking, error) {
	if n.Method == "" {
		n.Method = Online
	}
	if b, err := s.byKey(ctx, userID, idemKey); err == nil {
		return b, n.sameAs(b)
	}
	if n.Method == Online && s.OnlineOff {
		return Booking{}, ErrOnlineOff
	}
	rows, err := s.DB.Query(ctx, `
		insert into booking.bookings (user_id, garage_id, vehicle_id, start_time, end_time,
			hourly_rate, billable_hours, total_price, payment_deadline, idempotency_key, payment_method, status)
		select $1::uuid, g.id, $3::uuid, $4::timestamptz, $5::timestamptz,
			g.price_per_hour, h, g.price_per_hour * h,
			case when $8::text = 'garage' then $4::timestamptz else least(now() + make_interval(secs => $6::float8), $4::timestamptz) end,
			$7::text, $8::text, case when $8::text = 'garage' then 'confirmed' else 'pending_payment' end
		from booking.v_garage_terms g,
			ceil(extract(epoch from ($5::timestamptz - $4::timestamptz)) / 3600) h
		where g.id = $2::uuid
		returning `+columns,
		userID, n.GarageID, n.VehicleID, n.Start, n.End, s.Hold.Seconds(), idemKey, n.Method)
	if err == nil {
		var b Booking
		if b, err = pgx.CollectExactlyOneRow(rows, pgx.RowToStructByPos[Booking]); err == nil {
			return b, nil
		}
	}
	// A parallel retry with the same key may have won the race.
	if b, e := s.byKey(ctx, userID, idemKey); e == nil {
		return b, n.sameAs(b)
	}
	if errors.Is(err, pgx.ErrNoRows) {
		return Booking{}, ErrNotFound
	}
	return Booking{}, err
}

func (n NewBooking) sameAs(b Booking) error {
	near := func(x, y time.Time) bool { return x.Sub(y).Abs() < time.Millisecond } // the database keeps microseconds
	if !strings.EqualFold(n.GarageID, b.GarageID) || !near(n.Start, b.Start) || !near(n.End, b.End) || n.Method != b.PaymentMethod {
		return ErrKeyReused
	}
	return nil
}

func (s *Store) byKey(ctx context.Context, userID, key string) (Booking, error) {
	rows, err := s.DB.Query(ctx, `select `+columns+` from booking.bookings
		where user_id = $1::uuid and idempotency_key = $2`, userID, key)
	if err != nil {
		return Booking{}, err
	}
	return pgx.CollectExactlyOneRow(rows, pgx.RowToStructByPos[Booking])
}

// Cancel only touches the caller's own booking. app.actor feeds the status history.
// Cancelling twice is fine: the first answer may have been lost on the way.
func (s *Store) Cancel(ctx context.Context, userID, bookingID, reason string) error {
	return pgx.BeginFunc(ctx, s.DB, func(tx pgx.Tx) error {
		if _, err := tx.Exec(ctx, `select set_config('app.actor', $1, true)`, userID); err != nil {
			return err
		}
		tag, err := tx.Exec(ctx, `update booking.bookings
			set status = 'cancelled', cancelled_at = now(), cancellation_reason = $3
			where id = $1::uuid and user_id = $2::uuid
			  and status in ('pending_payment', 'confirmed') and start_time > now()`, bookingID, userID, reason)
		if err != nil || tag.RowsAffected() == 1 {
			return err
		}
		var status string
		err = tx.QueryRow(ctx, `select status from booking.bookings where id = $1::uuid and user_id = $2::uuid`, bookingID, userID).Scan(&status)
		switch {
		case errors.Is(err, pgx.ErrNoRows):
			return ErrNotFound
		case err != nil || status == "cancelled":
			return err
		}
		return ErrTooLate
	})
}

// Sweep moves bookings along when time passes. It is safe to repeat and safe to
// run in every replica at once.
func (s *Store) Sweep(ctx context.Context) error {
	for _, q := range []string{
		`update booking.bookings set status = 'expired', expired_at = now() where id in (
			select id from booking.bookings where status = 'pending_payment' and payment_deadline <= now()
			order by id limit 200 for update skip locked)`,
		// Nobody came who wanted to pay at the garage. This also has to come before the next one.
		`update booking.bookings set status = 'expired', expired_at = now(), no_show_at = now() where id in (
			select id from booking.bookings where status in ('confirmed','in_progress') and payment_method = 'garage'
			and payment_status = 'pending' and arrived_at is null and booking.arrive_by(start_time, end_time) <= now()
			order by id limit 200 for update skip locked)`,
		`update booking.bookings set status = 'completed', completed_at = now() where id in (
			select id from booking.bookings where status in ('confirmed','in_progress')
			and (payment_status in ('paid', 'paid_at_garage') or payment_method = 'garage' and arrived_at is not null)
			and end_time <= now() order by id limit 200 for update skip locked)`,
		`update booking.bookings set status = 'in_progress' where id in (
			select id from booking.bookings where status = 'confirmed' and start_time <= now() and end_time > now()
			order by id limit 200 for update skip locked)`,
	} {
		if _, err := s.DB.Exec(ctx, q); err != nil {
			return err
		}
	}
	return nil
}

// OnEvent confirms a booking when payment-service reports verified money.
// If the booking can no longer be honoured it asks payment-service for a refund.
func (s *Store) OnEvent(ctx context.Context, topic string, payload []byte) error {
	if topic != "payment.succeeded" && topic != "payment.refunded" {
		return nil
	}
	var e struct {
		PaymentID     string `json:"payment_id"`
		BookingID     string `json:"booking_id"`
		PaymentStatus string `json:"payment_status"`
	}
	if err := json.Unmarshal(payload, &e); err != nil {
		return err
	}
	if topic == "payment.refunded" {
		// The refund of a second payment leaves the booking as it is: the first one paid for it.
		_, err := s.DB.Exec(ctx, `update booking.bookings set payment_status = $3::text
			where id = $1::uuid and paid_payment_id = $2::uuid`, e.BookingID, e.PaymentID, e.PaymentStatus)
		return err
	}
	tag, err := s.DB.Exec(ctx, `update booking.bookings
		set status = 'confirmed', payment_status = 'paid', paid_payment_id = $2::uuid
		where id = $1::uuid and status in ('pending_payment', 'expired')`, e.BookingID, e.PaymentID)
	if err == nil && tag.RowsAffected() == 1 {
		return nil
	}
	if err != nil && Code(err) != "PL004" {
		return err // unexpected: retry later
	}
	// Full, cancelled, or already paid by another attempt. A repeat of the same
	// event matches paid_payment_id and does nothing.
	_, err = s.DB.Exec(ctx, `insert into booking.outbox (topic, payload)
		select 'booking.unfulfillable', jsonb_build_object('booking_id', id, 'payment_id', $2::text)
		from booking.bookings where id = $1::uuid and paid_payment_id is distinct from $2::uuid`,
		e.BookingID, e.PaymentID)
	return err
}

// Code returns the SQLSTATE that the database raised, such as PL004.
func Code(err error) string {
	var pg *pgconn.PgError
	if errors.As(err, &pg) {
		return pg.Code
	}
	return ""
}
