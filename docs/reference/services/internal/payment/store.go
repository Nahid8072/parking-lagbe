package payment

import (
	"context"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

// MarkPaid runs after Verify. A repeated callback updates no rows, so the event
// is written exactly once per payment.
func MarkPaid(ctx context.Context, db *pgxpool.Pool, paymentID, bankTranID string) error {
	return pgx.BeginFunc(ctx, db, func(tx pgx.Tx) error {
		_, err := tx.Exec(ctx, `
			with paid as (
				update payment.payments set status = 'paid', paid_at = now(), gateway_reference = $2
				where id = $1::uuid and status in ('pending', 'failed')
				returning id, booking_id
			)
			insert into payment.outbox (topic, payload)
			select 'payment.succeeded', jsonb_build_object('payment_id', id, 'booking_id', booking_id) from paid`,
			paymentID, bankTranID)
		return err
	})
}
