package payment

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"math/big"
	"net"
	"net/http"
	"net/url"
	"strings"
	"time"
)

// LiveURL is the only address where real money moves. Any other one is a test.
const LiveURL = "https://securepay.sslcommerz.com"

type SSLCommerz struct {
	BaseURL          string // https://sandbox.sslcommerz.com or LiveURL
	StoreID, StorePW string
	HTTP             *http.Client
}

func NewSSLCommerz(base, id, pw string) *SSLCommerz {
	return &SSLCommerz{strings.TrimRight(base, "/"), id, pw, &http.Client{
		Timeout: 15 * time.Second,
		// The addresses contain the password, so they must not be repeated to another host.
		CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse },
	}}
}

func (s *SSLCommerz) Live() bool { return s.BaseURL == LiveURL }

// Ready is false without keys. The service still runs then, but nobody can pay.
func (s *SSLCommerz) Ready() bool { return s.StoreID != "" && s.StorePW != "" }

// text accepts a number where a text is expected, because the gateway sends both.
type text string

func (t *text) UnmarshalJSON(b []byte) error {
	if string(b) == "null" {
		return nil
	}
	if len(b) > 0 && b[0] == '"' {
		return json.Unmarshal(b, (*string)(t))
	}
	*t = text(b)
	return nil
}

type Validation struct {
	Status     text `json:"status"`
	TranID     text `json:"tran_id"`
	ValID      text `json:"val_id"`
	Amount     text `json:"amount"`
	Currency   text `json:"currency"`
	BankTranID text `json:"bank_tran_id"`
	RiskLevel  text `json:"risk_level"`
}

func (v Validation) paid() bool { return v.Status == "VALID" || v.Status == "VALIDATED" }

var (
	// ErrRejected means that this is no proof of payment.
	ErrRejected = errors.New("payment rejected")
	// ErrHold is a rejection where the gateway does have money for this payment. A person decides.
	ErrHold = errors.New("needs a person")
	// ErrNotSent means that the gateway surely did not get the request.
	ErrNotSent = errors.New("not sent")
	// ErrRefused is a clear no from the gateway.
	ErrRefused = errors.New("refused")
)

// call sends a request and reads the JSON answer. No error from here contains the address of
// the request, because the address contains the password.
func (s *SSLCommerz) call(ctx context.Context, what, method, path string, form url.Values, out any) error {
	form.Set("store_id", s.StoreID)
	form.Set("store_passwd", s.StorePW)
	form.Set("format", "json")
	form.Set("v", "1")
	address, body := s.BaseURL+path, io.Reader(nil)
	if method == http.MethodGet {
		address += "?" + form.Encode()
	} else {
		body = strings.NewReader(form.Encode())
	}
	req, err := http.NewRequestWithContext(ctx, method, address, body)
	if err != nil {
		return fmt.Errorf("sslcommerz: %s: bad base URL: %w", what, ErrNotSent)
	}
	if method != http.MethodGet {
		req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	}
	res, err := s.HTTP.Do(req)
	if err != nil {
		var op *net.OpError
		if errors.As(err, &op) && op.Op == "dial" {
			return fmt.Errorf("sslcommerz: %s: no connection: %w", what, ErrNotSent)
		}
		return fmt.Errorf("sslcommerz: %s: no answer", what)
	}
	defer res.Body.Close()
	if err := json.NewDecoder(io.LimitReader(res.Body, 4<<20)).Decode(out); err != nil || res.StatusCode != http.StatusOK {
		return fmt.Errorf("sslcommerz: %s: unreadable reply, HTTP %d", what, res.StatusCode)
	}
	return nil
}

// said is the gateway's own explanation, for a log or the list of problems.
func (s *SSLCommerz) said(parts ...text) string {
	var words []string
	for _, p := range parts {
		if p != "" {
			words = append(words, string(p))
		}
	}
	t := []rune(strings.Join(words, ": "))
	out := string(t[:min(len(t), 300)])
	if s.StorePW != "" {
		out = strings.ReplaceAll(out, s.StorePW, "***")
	}
	return out
}

// Order is what the gateway wants to know to open a payment page.
type Order struct {
	TranID, Amount, Name, Email, Phone string
	// Where the browser returns to, and where the gateway reports the result.
	SuccessURL, FailURL, CancelURL, NoticeURL string
}

// Open makes a payment page and returns its address.
func (s *SSLCommerz) Open(ctx context.Context, o Order) (page string, err error) {
	short := func(v string, max int) string {
		r := []rune(v)
		return string(r[:min(len(r), max)])
	}
	phone := short(o.Phone, 20)
	if phone == "" {
		phone = "Not given" // it must be filled, and an invented number could be somebody's
	}
	var out struct {
		Status, Failedreason text
		GatewayPageURL       string
	}
	err = s.call(ctx, "open", http.MethodPost, "/gwprocess/v4/api.php", url.Values{
		"total_amount": {o.Amount}, "currency": {"BDT"}, "tran_id": {o.TranID},
		"success_url": {o.SuccessURL}, "fail_url": {o.FailURL}, "cancel_url": {o.CancelURL}, "ipn_url": {o.NoticeURL},
		"emi_option": {"0"}, "shipping_method": {"NO"}, "num_of_item": {"1"},
		"product_name": {"Parking"}, "product_category": {"Parking"}, "product_profile": {"non-physical-goods"},
		"cus_name": {short(o.Name, 50)}, "cus_email": {short(o.Email, 50)}, "cus_phone": {phone},
		// Required, but nobody needs the customer's address to sell parking.
		"cus_add1": {"Bangladesh"}, "cus_city": {"Dhaka"}, "cus_postcode": {"1000"}, "cus_country": {"Bangladesh"},
	}, &out)
	if err != nil {
		return "", err
	}
	if out.Status != "SUCCESS" {
		return "", fmt.Errorf("sslcommerz: open: %w: %s", ErrRefused, s.said(out.Status, out.Failedreason))
	}
	u, err := url.Parse(out.GatewayPageURL)
	// A stand-in on this computer has no certificate. The gateway always does.
	if err != nil || u.Host == "" || (u.Scheme != "https" && !(u.Scheme == "http" && strings.HasPrefix(s.BaseURL, "http:"))) {
		return "", errors.New("sslcommerz: open: no usable page address")
	}
	return out.GatewayPageURL, nil
}

// Verify asks SSLCommerz directly. What the browser or the IPN body says is only
// a hint that there is something to check.
func (s *SSLCommerz) Verify(ctx context.Context, valID, wantTranID, wantAmount string) (Validation, error) {
	var v Validation
	if err := s.call(ctx, "validation", http.MethodGet, "/validator/api/validationserverAPI.php", url.Values{"val_id": {valID}}, &v); err != nil {
		return Validation{}, err
	}
	switch {
	case !v.paid():
		return v, fmt.Errorf("%w: status %q", ErrRejected, s.said(v.Status))
	case string(v.TranID) != wantTranID:
		return v, fmt.Errorf("%w: transaction mismatch", ErrRejected)
	case v.Currency != "BDT" || !sameAmount(string(v.Amount), wantAmount):
		return v, fmt.Errorf("%w: %w: amount or currency mismatch, got %s", ErrRejected, ErrHold, s.said(v.Amount+" "+v.Currency))
	case v.RiskLevel == "1":
		return v, fmt.Errorf("%w: %w: flagged as risky by the gateway", ErrRejected, ErrHold)
	}
	return v, nil
}

// Find asks for everything the gateway knows by our own ID. The list is empty when nobody
// has tried to pay yet.
func (s *SSLCommerz) Find(ctx context.Context, tranID string) ([]Validation, error) {
	var out struct {
		APIConnect text
		Element    json.RawMessage `json:"element"`
	}
	if err := s.call(ctx, "query", http.MethodGet, "/validator/api/merchantTransIDvalidationAPI.php", url.Values{"tran_id": {tranID}}, &out); err != nil {
		return nil, err
	}
	if out.APIConnect != "DONE" {
		return nil, fmt.Errorf("sslcommerz: query: %w: %s", ErrRefused, s.said(out.APIConnect))
	}
	var found []Validation
	if len(out.Element) > 0 && out.Element[0] == '[' {
		if err := json.Unmarshal(out.Element, &found); err != nil {
			return nil, errors.New("sslcommerz: query: unreadable list")
		}
	}
	return found, nil
}

type refundReply struct {
	APIConnect  text
	Status      text `json:"status"`
	RefundRefID text `json:"refund_ref_id"`
	ErrorReason text `json:"errorReason"`
}

// Refund asks for money to be sent back. It returns the gateway's reference of the refund.
// Only ErrNotSent makes it safe to ask again.
func (s *SSLCommerz) Refund(ctx context.Context, refundID, bankTranID, amount, remarks string) (string, error) {
	var out refundReply
	err := s.call(ctx, "refund", http.MethodGet, "/validator/api/merchantTransIDvalidationAPI.php", url.Values{
		"bank_tran_id": {bankTranID}, "refund_trans_id": {refundID}, "refe_id": {refundID},
		"refund_amount": {amount}, "refund_remarks": {remarks},
	}, &out)
	switch {
	case err != nil:
		return "", err
	case out.APIConnect != "DONE" || (out.Status != "success" && out.Status != "processing"):
		return "", fmt.Errorf("sslcommerz: refund: %w: %s", ErrRefused, s.said(out.APIConnect, out.Status, out.ErrorReason))
	case out.RefundRefID == "":
		return "", errors.New("sslcommerz: refund: accepted, but without a reference")
	}
	return string(out.RefundRefID), nil
}

// RefundDone reports whether an accepted refund has reached the customer.
func (s *SSLCommerz) RefundDone(ctx context.Context, reference string) (bool, error) {
	var out refundReply
	if err := s.call(ctx, "refund query", http.MethodGet, "/validator/api/merchantTransIDvalidationAPI.php", url.Values{"refund_ref_id": {reference}}, &out); err != nil {
		return false, err
	}
	switch {
	case out.APIConnect == "DONE" && out.Status == "refunded":
		return true, nil
	case out.APIConnect == "DONE" && out.Status == "cancelled":
		return false, fmt.Errorf("sslcommerz: refund query: %w: %s", ErrRefused, s.said(out.Status, out.ErrorReason))
	case out.APIConnect == "DONE" && out.Status == "processing":
		return false, nil
	}
	return false, fmt.Errorf("sslcommerz: refund query: %s", s.said(out.APIConnect, out.Status, out.ErrorReason))
}

func sameAmount(a, b string) bool {
	x, ok1 := new(big.Rat).SetString(a)
	y, ok2 := new(big.Rat).SetString(b)
	return ok1 && ok2 && x.Cmp(y) == 0
}
