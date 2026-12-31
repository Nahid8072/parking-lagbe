package booking

import (
	"context"
	"errors"

	"github.com/jackc/pgx/v5"
)

// How a booking is paid. Money at the garage goes from the driver to the owner, and this
// website only writes down what the owner says about it. It can never become "paid", which
// means that SSLCommerz confirmed the money.
const (
	Online   = "online"
	AtGarage = "garage"
)

var (
	// ErrOnlineOff is an online booking while nobody can pay online.
	ErrOnlineOff = errors.New("online payment is not set up")
	// ErrNotNow is an owner's button outside of its time, or for a booking that is not paid at the garage.
	ErrNotNow = errors.New("the owner cannot record this now")
)

// RecordArrival notes that the driver is here, so the space is no longer given free.
func (s *Store) RecordArrival(ctx context.Context, ownerID, bookingID string) error {
	return s.record(ctx, ownerID, bookingID, false)
}

// RecordPayment notes that the owner has the money.
func (s *Store) RecordPayment(ctx context.Context, ownerID, bookingID string) error {
	return s.record(ctx, ownerID, bookingID, true)
}

// Pressing twice changes nothing. A booking that was already counted as a no-show comes back:
// it goes on if its space is still free, or is completed when its time is over.
func (s *Store) record(ctx context.Context, ownerID, bookingID string, payment bool) error {
	return pgx.BeginFunc(ctx, s.DB, func(tx pgx.Tx) error {
		if _, err := tx.Exec(ctx, `select set_config('app.actor', $1, true)`, ownerID); err != nil {
			return err
		}
		// The lock comes first, so that the next question sees what an earlier press or the sweep did.
		tag, err := tx.Exec(ctx, `select 1 from booking.bookings where id = $1::uuid
			and garage_id in (select id from booking.v_garage where owner_id = $2::uuid) for update`, bookingID, ownerID)
		if err != nil {
			return err
		}
		if tag.RowsAffected() == 0 {
			return ErrNotFound
		}
		var done, allowed bool
		if err := tx.QueryRow(ctx, `
			select payment_status = 'paid_at_garage' or arrived and not $3::boolean,
			       case when $3::boolean then can_record_payment else can_record_arrival end
			from booking.v_booking where id = $1::uuid and owner_id = $2::uuid`, bookingID, ownerID, payment).Scan(&done, &allowed); err != nil {
			return err
		}
		if done {
			return nil
		}
		if !allowed {
			return ErrNotNow
		}
		_, err = tx.Exec(ctx, `update booking.bookings set
				arrived_at     = coalesce(arrived_at, now()),
				no_show_at     = null,
				expired_at     = null,
				payment_status = case when $3::boolean then 'paid_at_garage' else payment_status end,
				garage_paid_at = case when $3::boolean then now() end,
				garage_paid_by = case when $3::boolean then $2::uuid end,
				status         = case when status <> 'expired' then status when end_time > now() then 'in_progress' else 'completed' end,
				completed_at   = case when status = 'expired' and end_time <= now() then now() else completed_at end
			where id = $1::uuid and garage_id in (select id from booking.v_garage where owner_id = $2::uuid)`, bookingID, ownerID, payment)
		return err
	})
}
