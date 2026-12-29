package payment

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"math/big"
	"net/http"
	"net/url"
	"time"
)

type SSLCommerz struct {
	BaseURL          string // https://sandbox.sslcommerz.com or https://securepay.sslcommerz.com
	StoreID, StorePW string
	HTTP             *http.Client
}

func NewSSLCommerz(base, id, pw string) *SSLCommerz {
	return &SSLCommerz{base, id, pw, &http.Client{Timeout: 15 * time.Second}}
}

type Validation struct {
	Status     string `json:"status"`
	TranID     string `json:"tran_id"`
	ValID      string `json:"val_id"`
	Amount     string `json:"amount"`
	Currency   string `json:"currency"`
	BankTranID string `json:"bank_tran_id"`
	RiskLevel  string `json:"risk_level"`
}

var ErrRejected = errors.New("payment rejected")

// Verify asks SSLCommerz directly. What the browser or the IPN body says is only
// a hint that there is something to check.
func (s *SSLCommerz) Verify(ctx context.Context, valID, wantTranID, wantAmount string) (Validation, error) {
	q := url.Values{"val_id": {valID}, "store_id": {s.StoreID}, "store_passwd": {s.StorePW}, "format": {"json"}}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, s.BaseURL+"/validator/api/validationserverAPI.php?"+q.Encode(), nil)
	if err != nil {
		return Validation{}, errors.New("sslcommerz: bad base URL")
	}
	res, err := s.HTTP.Do(req)
	if err != nil {
		// Do not wrap err: it contains the URL, and the URL contains the password.
		return Validation{}, errors.New("sslcommerz: validation request failed")
	}
	defer res.Body.Close()
	var v Validation
	if err := json.NewDecoder(res.Body).Decode(&v); err != nil {
		return Validation{}, fmt.Errorf("sslcommerz: unreadable reply, HTTP %d", res.StatusCode)
	}
	switch {
	case v.Status != "VALID" && v.Status != "VALIDATED":
		return v, fmt.Errorf("%w: status %q", ErrRejected, v.Status)
	case v.TranID != wantTranID:
		return v, fmt.Errorf("%w: transaction mismatch", ErrRejected)
	case v.Currency != "BDT" || !sameAmount(v.Amount, wantAmount):
		return v, fmt.Errorf("%w: amount or currency mismatch", ErrRejected)
	case v.RiskLevel == "1":
		return v, fmt.Errorf("%w: flagged as risky, hold for manual review", ErrRejected)
	}
	return v, nil
}

func sameAmount(a, b string) bool {
	x, ok1 := new(big.Rat).SetString(a)
	y, ok2 := new(big.Rat).SetString(b)
	return ok1 && ok2 && x.Cmp(y) == 0
}
