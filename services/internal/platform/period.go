package platform

import (
	"fmt"
	"net/url"
	"time"
)

// Bangladesh has one time zone, without summer time.
var dhaka = time.FixedZone("Asia/Dhaka", 6*3600)

const daysAhead = 90

// Period is a time to park.
type Period struct{ From, To time.Time }

// ReadPeriod reads from and to. It wants a time in the future, inside one day in Bangladesh.
func ReadPeriod(q url.Values, now time.Time) (p Period, bad *Problem) {
	var err1, err2 error
	p.From, err1 = time.Parse(time.RFC3339, q.Get("from"))
	p.To, err2 = time.Parse(time.RFC3339, q.Get("to"))
	if err1 != nil || err2 != nil {
		return p, Invalid("Choose a start and an end time")
	}
	if !p.To.After(p.From) {
		return p, Invalid("End time must be after start time")
	}
	// A minute of grace, for a phone whose clock is a little behind.
	if p.From.Before(now.Add(-time.Minute)) {
		return p, Invalid("Start time must be in the future")
	}
	if bad := TooFarAhead(p.From, now); bad != nil {
		return p, bad
	}
	y, m, d := p.From.In(dhaka).Date()
	if p.To.After(time.Date(y, m, d+1, 0, 0, 0, 0, dhaka)) {
		return p, Invalid("Choose a start and an end on the same day")
	}
	return p, nil
}

// TooFarAhead refuses a start that nobody can plan for yet.
func TooFarAhead(start, now time.Time) *Problem {
	if start.After(now.AddDate(0, 0, daysAhead)) {
		return Invalid(fmt.Sprintf("Choose a day in the next %d days", daysAhead))
	}
	return nil
}
