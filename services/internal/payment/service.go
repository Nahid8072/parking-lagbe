package payment

import (
	"context"
	"errors"
	"log/slog"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"parkinglagbe/internal/platform"
)

// Service takes payments. The gateway's own answer is the only thing that makes one paid.
type Service struct {
	DB      *pgxpool.Pool
	Gateway *SSLCommerz
	API     string // the public address of the Go API, for the gateway to return to
	Web     string // the website
}

var (
	// ErrNotPayable is a booking that is paid, over, or not the caller's.
	ErrNotPayable = errors.New("the booking cannot be paid")
	ErrAmount     = errors.New("the gateway does not take this amount")
	ErrGateway    = errors.New("the gateway did not open a payment page")
)

// Started is where to go next. Without a page there is nothing to pay any more: an earlier
// attempt has gone through, and its own page on the website shows the rest.
type Started struct {
	PaymentID string `json:"payment_id"`
	URL       string `json:"url"`
}

// Start opens a payment page for a booking of the caller. The amount comes from the database.
func (s *Service) Start(ctx context.Context, userID, bookingID string) (Started, error) {
	earlier, err := s.Of(ctx, userID, bookingID)
	if err != nil {
		return Started{}, err
	}
	if !s.Gateway.Ready() {
		return Started{}, ErrGateway
	}
	// Somebody who paid and came back too early would otherwise pay twice.
	asked := 0
	for _, p := range earlier {
		if p.Status == "pending" && !p.Held && p.Test != s.Gateway.Live() && asked < 3 {
			asked++
			if err := s.settle(ctx, p, ""); err != nil {
				slog.Error("earlier payment not checked", "payment", p.ID, "err", err)
				return Started{}, ErrGateway
			}
			if p, err = s.mine(ctx, userID, p.ID); err != nil {
				return Started{}, err
			}
		}
		if p.Held || (p.Status == "paid" && p.Refund == "") {
			return Started{PaymentID: p.ID}, nil
		}
	}

	var o Order
	var id string
	var fits bool
	err = s.DB.QueryRow(ctx, `select b.total_price between 10 and 500000, c.full_name, coalesce(c.phone, ''), coalesce(c.email, '')
		from payment.v_payable_booking b join payment.v_payer c on c.id = b.user_id
		where b.id = $1::uuid and b.user_id = $2::uuid`, bookingID, userID).Scan(&fits, &o.Name, &o.Phone, &o.Email)
	switch {
	case errors.Is(err, pgx.ErrNoRows):
		return Started{}, ErrNotPayable
	case err != nil:
		return Started{}, err
	case !fits:
		return Started{}, ErrAmount
	}
	err = s.DB.QueryRow(ctx, `insert into payment.payments (booking_id, user_id, provider, amount, currency, is_test)
		select id, user_id, 'sslcommerz', total_price, currency, $3::boolean from payment.v_payable_booking
		where id = $1::uuid and user_id = $2::uuid
		returning id::text, tran_id, amount::text`, bookingID, userID, !s.Gateway.Live()).Scan(&id, &o.TranID, &o.Amount)
	if errors.Is(err, pgx.ErrNoRows) { // the deadline passed just now
		return Started{}, ErrNotPayable
	}
	if err != nil {
		return Started{}, err
	}
	back := s.API + "/v1/payments/return/"
	o.SuccessURL, o.FailURL, o.CancelURL = back+"success/"+id, back+"fail/"+id, back+"cancel/"+id
	o.NoticeURL = s.API + "/v1/payments/ipn/sslcommerz"

	page, err := s.Gateway.Open(ctx, o)
	if err != nil {
		slog.Error("payment page not opened", "payment", id, "err", err)
		// Nobody got an address to pay at, so this attempt is over.
		if _, e := s.DB.Exec(context.WithoutCancel(ctx), `update payment.payments set status = 'failed' where id = $1::uuid and status = 'pending'`, id); e != nil {
			slog.Error("payment not marked failed", "payment", id, "err", e)
		}
		return Started{}, ErrGateway
	}
	return Started{PaymentID: id, URL: page}, nil
}

// settle asks the gateway about a payment and keeps the answer. valID comes from a notice and
// is only a hint: a wrong one changes nothing. An error means that nobody knows yet.
func (s *Service) settle(ctx context.Context, p Payment, valID string) error {
	if p.Status != "pending" && p.Status != "failed" {
		return nil
	}
	if valID != "" {
		if done, err := s.accept(ctx, p, valID); done || err != nil {
			return err
		}
	}
	found, err := s.Gateway.Find(ctx, p.tranID)
	if err != nil {
		return err
	}
	over := len(found) > 0
	for _, v := range found {
		if v.paid() {
			if done, err := s.accept(ctx, p, string(v.ValID)); done || err != nil {
				return err
			}
		}
		over = over && (v.Status == "FAILED" || v.Status == "CANCELLED" || v.Status == "EXPIRED")
	}
	if over {
		_, err = s.DB.Exec(ctx, `update payment.payments set status = 'failed' where id = $1::uuid and status = 'pending'`, p.ID)
	}
	return err
}

// accept checks one transaction of the gateway. It is done when that settles the payment.
func (s *Service) accept(ctx context.Context, p Payment, valID string) (done bool, err error) {
	v, err := s.Gateway.Verify(ctx, valID, p.tranID, p.Amount)
	switch {
	case errors.Is(err, ErrHold):
		return true, s.hold(ctx, p, v, err.Error())
	case errors.Is(err, ErrRejected):
		return false, nil
	case err != nil:
		return false, err
	}
	if err := s.record(ctx, p.ID, "validation", v); err != nil {
		return false, err
	}
	err = MarkPaid(ctx, s.DB, p.ID, string(v.BankTranID))
	if isDuplicate(err) {
		return true, s.hold(ctx, p, v, "the bank's reference belongs to another payment")
	}
	return err == nil, err
}

// hold keeps a payment for a person. The booking stays unpaid.
func (s *Service) hold(ctx context.Context, p Payment, v Validation, why string) error {
	tag, err := s.DB.Exec(ctx, `update payment.payments set review_reason = $2::text
		where id = $1::uuid and status in ('pending', 'failed') and review_reason is null`, p.ID, why)
	if err != nil || tag.RowsAffected() == 0 {
		return err
	}
	slog.Error("payment needs a person", "payment", p.ID, "why", why)
	return s.record(ctx, p.ID, "validation", v)
}

// Notice handles what the gateway, or somebody who pretends to be it, sent.
func (s *Service) Notice(ctx context.Context, form map[string]string) error {
	p, err := s.one(ctx, `select `+paymentColumns+` from payment.payments p where p.tran_id = $1::text`, form["tran_id"])
	if err != nil && !errors.Is(err, platform.ErrNotFound) {
		return err
	}
	if e := s.record(ctx, p.ID, "ipn", form); e != nil {
		return e
	}
	if err != nil || p.Held || p.Test == s.Gateway.Live() {
		return nil
	}
	return s.settle(ctx, p, form["val_id"])
}

// Check is for the customer who waits: it asks the gateway, at most every 8 seconds, and tells
// what is known. When the gateway does not answer, what is known stays as it is.
func (s *Service) Check(ctx context.Context, userID, id string) (Payment, error) {
	p, err := s.one(ctx, `update payment.payments p set checked_at = now()
		where id = $1::uuid and user_id = $2::uuid and status in ('pending', 'failed') and review_reason is null
		  and is_test = $3::boolean and (checked_at is null or checked_at < now() - interval '8 seconds')
		returning `+paymentColumns, id, userID, !s.Gateway.Live())
	if err == nil {
		if e := s.settle(ctx, p, ""); e != nil {
			slog.Warn("payment not checked", "payment", p.ID, "err", e)
		}
	} else if !errors.Is(err, platform.ErrNotFound) {
		return Payment{}, err
	}
	return s.mine(ctx, userID, id)
}

// CatchUp finds payments whose notice never came. A failed one is looked up too, because the
// gateway may have let the customer try again on the same page. It asks less and less often,
// and every copy of the service may run it.
func (s *Service) CatchUp(ctx context.Context) error {
	if !s.Gateway.Ready() {
		return nil
	}
	open, err := s.list(ctx, `update payment.payments p set checked_at = now() where id in (
			select id from payment.payments
			where status in ('pending', 'failed') and review_reason is null and is_test = $1::boolean
			  and created_at between now() - interval '3 days' and now() - interval '5 minutes'
			  and (checked_at is null or now() - checked_at > greatest(interval '2 minutes', (checked_at - created_at) / 2))
			order by checked_at nulls first limit 20 for update skip locked)
		returning `+paymentColumns, !s.Gateway.Live())
	if err != nil {
		return err
	}
	var failed error
	for _, p := range open {
		if err := s.settle(ctx, p, ""); err != nil {
			failed = err
		}
	}
	// Nobody pays after three days on a page that has long expired.
	_, err = s.DB.Exec(ctx, `update payment.payments set status = 'failed'
		where status = 'pending' and review_reason is null and created_at < now() - interval '3 days'`)
	return errors.Join(failed, err)
}

// within gives a request to the gateway its full time, also when the service is told to stop:
// a refund must not be cut off halfway.
func within(ctx context.Context) (context.Context, context.CancelFunc) {
	return context.WithTimeout(context.WithoutCancel(ctx), 18*time.Second)
}
