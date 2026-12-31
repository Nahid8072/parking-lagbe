package payment

import (
	"context"
	"encoding/json"
	"errors"
	"log/slog"
	"strings"

	"github.com/jackc/pgx/v5"
)

// OnEvent asks for refunds. The table takes one refund per payment, so a repeated event, or
// both events for one payment, change nothing.
func (s *Service) OnEvent(ctx context.Context, topic string, payload []byte) error {
	if topic != "booking.unfulfillable" && topic != "booking.cancelled" {
		return nil
	}
	var e struct {
		BookingID string `json:"booking_id"`
		PaymentID string `json:"payment_id"`
	}
	if err := json.Unmarshal(payload, &e); err != nil {
		return err
	}
	if topic == "booking.unfulfillable" {
		// We took money and have no space for it: all of it goes back, whatever the rules say.
		_, err := s.DB.Exec(ctx, `insert into payment.refunds (payment_id, amount, reason)
			select id, amount, $3::text from payment.payments
			where id = $1::uuid and booking_id = $2::uuid and status = 'paid'
			on conflict (payment_id) do nothing`, e.PaymentID, e.BookingID, topic)
		return err
	}
	// The rule itself is in the view: everything back until the start.
	_, err := s.DB.Exec(ctx, `insert into payment.refunds (payment_id, amount, reason)
		select p.id, p.amount, $2::text from payment.payments p join payment.v_refundable_booking b on b.id = p.booking_id
		where b.id = $1::uuid and p.status = 'paid'
		on conflict (payment_id) do nothing`, e.BookingID, topic)
	return err
}

type refund struct {
	ID, PaymentID, Reference, Amount, Reason string
	ref                                      string // of the bank, for the payment
	tranID                                   string
}

const refundColumns = `r.id::text, r.payment_id::text, coalesce(r.gateway_reference, ''), r.amount::text, r.reason,
	coalesce(p.gateway_reference, ''), left(replace(r.id::text, '-', ''), 30)`

func (s *Service) nextRefund(ctx context.Context, set, where string) (*refund, error) {
	var r refund
	err := s.DB.QueryRow(ctx, `update payment.refunds r set `+set+` from payment.payments p
		where p.id = r.payment_id and r.id = (
			select r.id from payment.refunds r join payment.payments p on p.id = r.payment_id
			where p.is_test = $1::boolean and `+where+` order by r.created_at limit 1 for update of r skip locked)
		returning `+refundColumns, !s.Gateway.Live()).Scan(&r.ID, &r.PaymentID, &r.Reference, &r.Amount, &r.Reason, &r.ref, &r.tranID)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	return &r, err
}

// Refund sends waiting refunds and asks how the accepted ones are doing. Every copy may run it.
//
// A refund is marked "sending" before the request leaves. If the answer is lost, nobody knows
// whether the money went, so it is not sent again: it goes on the list for a person.
func (s *Service) Refund(ctx context.Context) error {
	if !s.Gateway.Ready() {
		return nil
	}
	if _, err := s.DB.Exec(ctx, `update payment.refunds set status = 'failed',
		last_error = 'the service stopped while sending it. Look in the SSLCommerz panel before sending it again'
		where status = 'sending' and updated_at < now() - interval '5 minutes'`); err != nil {
		return err
	}
	for ctx.Err() == nil {
		r, err := s.nextRefund(ctx, `status = 'sending', attempts = r.attempts + 1`,
			`r.status = 'waiting' and (r.checked_at is null or r.checked_at < now() - least(r.attempts, 30) * interval '1 minute')`)
		if err != nil || r == nil {
			if err == nil {
				err = s.followRefunds(ctx)
			}
			return err
		}
		if err := s.send(ctx, r); err != nil {
			return err
		}
	}
	return nil
}

func (s *Service) send(ctx context.Context, r *refund) error {
	ctx, cancel := within(ctx)
	defer cancel()
	if r.ref == "" {
		return s.refundFailed(ctx, r, "the payment has no reference of the bank")
	}
	reference, err := s.Gateway.Refund(ctx, r.tranID, r.ref, r.Amount, "Parking: "+strings.TrimPrefix(r.Reason, "booking."))
	switch {
	case errors.Is(err, ErrNotSent):
		slog.Warn("refund not sent, will try again", "payment", r.PaymentID, "err", err)
		_, err = s.DB.Exec(ctx, `update payment.refunds set status = 'waiting', checked_at = now(), last_error = $2::text where id = $1::uuid`, r.ID, err.Error())
		return err
	case errors.Is(err, ErrRefused):
		return s.refundFailed(ctx, r, err.Error())
	case err != nil:
		return s.refundFailed(ctx, r, err.Error()+". Look in the SSLCommerz panel before sending it again")
	}
	_, err = s.DB.Exec(ctx, `update payment.refunds set status = 'accepted', gateway_reference = $2::text, checked_at = now(), last_error = null
		where id = $1::uuid`, r.ID, reference)
	return errors.Join(err, s.record(ctx, r.PaymentID, "refund", map[string]string{"refund_ref_id": reference, "amount": r.Amount, "reason": r.Reason}))
}

func (s *Service) refundFailed(ctx context.Context, r *refund, why string) error {
	slog.Error("refund needs a person", "payment", r.PaymentID, "why", why)
	_, err := s.DB.Exec(ctx, `update payment.refunds set status = 'failed', last_error = $2::text where id = $1::uuid`, r.ID, why)
	return err
}

// followRefunds asks about accepted refunds, less often as they get older.
func (s *Service) followRefunds(ctx context.Context) error {
	for range 20 {
		r, err := s.nextRefund(ctx, `checked_at = now()`, `r.status = 'accepted'
			and (r.checked_at is null or now() - r.checked_at > least(interval '12 hours', greatest(interval '1 minute', (r.checked_at - r.created_at) / 2)))`)
		if err != nil || r == nil {
			return err
		}
		done, err := s.Gateway.RefundDone(ctx, r.Reference)
		switch {
		case errors.Is(err, ErrRefused):
			if err := s.refundFailed(ctx, r, err.Error()); err != nil {
				return err
			}
		case err != nil:
			return err
		case done:
			if err := s.refunded(ctx, r); err != nil {
				return err
			}
		}
	}
	return nil
}

func (s *Service) refunded(ctx context.Context, r *refund) error {
	_, err := s.DB.Exec(ctx, `
		with done as (
			update payment.refunds set status = 'done', last_error = null where id = $1::uuid and status = 'accepted'
			returning payment_id, amount
		), back as (
			update payment.payments p set refunded_amount = done.amount,
				status = case when done.amount = p.amount then 'refunded' else 'partially_refunded' end
			from done where p.id = done.payment_id
			returning p.id, p.booking_id, p.status
		)
		insert into payment.outbox (topic, payload)
		select 'payment.refunded', jsonb_build_object('payment_id', id, 'booking_id', booking_id, 'payment_status', status) from back`, r.ID)
	return err
}
