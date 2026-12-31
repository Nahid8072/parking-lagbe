package garage

import (
	"cmp"
	"slices"
)

type Weights struct{ Distance, Price, Rating float64 }

var DefaultWeights = Weights{Distance: 0.5, Price: 0.3, Rating: 0.2} // PRD 14.4

type Candidate struct {
	ID        string
	DistanceM float64
	Price     float64 // total for the chosen period; for ranking only, never for billing
	AvgRating float64
	Reviews   int
	Score     float64
}

// Rank expects candidates that already passed the eligibility filter in search.sql.
func Rank(cs []Candidate, radiusM float64, w Weights) []Candidate {
	if len(cs) == 0 {
		return cs
	}
	lo, hi := cs[0].Price, cs[0].Price
	for _, c := range cs {
		lo, hi = min(lo, c.Price), max(hi, c.Price)
	}
	for i := range cs {
		c := &cs[i]
		d := 1 - min(c.DistanceM/radiusM, 1)
		p := 1.0 // all prices equal
		if hi > lo {
			p = (hi - c.Price) / (hi - lo)
		}
		r := fairRating(c.AvgRating, c.Reviews) / 5
		c.Score = w.Distance*d + w.Price*p + w.Rating*r
	}
	slices.SortFunc(cs, func(a, b Candidate) int {
		return cmp.Or(cmp.Compare(b.Score, a.Score), cmp.Compare(a.DistanceM, b.DistanceM), cmp.Compare(a.ID, b.ID))
	})
	return cs
}

// With few reviews the rating is pulled towards 3.8, so an unrated garage is
// treated as average and one 5-star review does not win outright.
func fairRating(avg float64, reviews int) float64 {
	const prior, priorWeight = 3.8, 5.0
	n := float64(reviews)
	return (prior*priorWeight + avg*n) / (priorWeight + n)
}
