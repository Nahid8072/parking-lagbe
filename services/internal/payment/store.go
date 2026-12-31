package payment

import (
	"context"
	"encoding/json"
	"errors"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"

	"parkinglagbe/internal/platform"
)

// Payment is one attempt to pay for a booking, as its customer sees it.
type Payment struct {
	ID        string `json:"id"`
	BookingID string `json:"booking_id"`
	Amount    string `json:"amount"` // decimal string, never a float
	Currency  string `json:"currency"`
	Status    string `json:"status"`
	Test      bool   `json:"test"`
	Held      bool   `json:"held"`   // a person has to look at it
	Refund    string `json:"refund"` // "", "started" or "done"

	tranID string
}

const paymentColumns = `p.id::text, p.booking_id::text, p.amount::text, p.currency, p.status, p.is_test,
	p.review_reason is not null,
	coalesce((select case r.status when 'done' then 'done' else 'started' end from payment.refunds r where r.payment_id = p.id), ''),
	p.tran_id`

func scan(row pgx.CollectableRow) (p Payment, err error) {
	err = row.Scan(&p.ID, &p.BookingID, &p.Amount, &p.Currency, &p.Status, &p.Test, &p.Held, &p.Refund, &p.tranID)
	return
}

func (s *Service) list(ctx context.Context, q string, args ...any) ([]Payment, error) {
	rows, err := s.DB.Query(ctx, q, args...)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, scan)
}

func (s *Service) one(ctx context.Context, q string, args ...any) (Payment, error) {
	found, err := s.list(ctx, q, args...)
	if err != nil {
		return Payment{}, err
	}
	if len(found) == 0 {
		return Payment{}, platform.ErrNotFound
	}
	return found[0], nil
}

// Of lists the caller's payments for one booking, the latest first.
func (s *Service) Of(ctx context.Context, userID, bookingID string) ([]Payment, error) {
	return s.list(ctx, `select `+paymentColumns+` from payment.payments p
		where p.booking_id = $1::uuid and p.user_id = $2::uuid order by p.created_at desc limit 20`, bookingID, userID)
}

func (s *Service) mine(ctx context.Context, userID, id string) (Payment, error) {
	return s.one(ctx, `select `+paymentColumns+` from payment.payments p where p.id = $1::uuid and p.user_id = $2::uuid`, id, userID)
}

// record keeps what the gateway sent, for audit and reconciliation. paymentID may be empty.
func (s *Service) record(ctx context.Context, paymentID, kind string, payload any) error {
	text, err := json.Marshal(payload)
	if err != nil {
		return err
	}
	_, err = s.DB.Exec(ctx, `insert into payment.payment_events (payment_id, kind, payload)
		values (nullif($1::text, '')::uuid, $2::text, $3::text::jsonb)`, paymentID, kind, string(text))
	return err
}

// MarkPaid runs after Verify. A repeated callback updates no rows, so the event
// is written exactly once per payment.
func MarkPaid(ctx context.Context, db *pgxpool.Pool, paymentID, bankTranID string) error {
	return pgx.BeginFunc(ctx, db, func(tx pgx.Tx) error {
		_, err := tx.Exec(ctx, `
			with paid as (
				update payment.payments set status = 'paid', paid_at = now(), gateway_reference = nullif($2, ''), review_reason = null
				where id = $1::uuid and status in ('pending', 'failed')
				returning id, booking_id
			)
			insert into payment.outbox (topic, payload)
			select 'payment.succeeded', jsonb_build_object('payment_id', id, 'booking_id', booking_id) from paid`,
			paymentID, bankTranID)
		return err
	})
}

func isDuplicate(err error) bool {
	var pg *pgconn.PgError
	return errors.As(err, &pg) && pg.Code == "23505"
}
