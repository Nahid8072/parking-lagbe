package platform

import (
	"encoding/json"
	"errors"
	"net/http"
	"strings"
	"unicode/utf8"

	"github.com/jackc/pgx/v5"
)

// Invalid is the answer to a request that must be corrected.
func Invalid(message string) *Problem {
	return &Problem{Status: 422, Code: "invalid_input", Message: message}
}

// ReadJSON refuses unknown fields, so a request that tries to set something it may not,
// such as a role or an owner, fails openly. When it returns false it has answered.
func ReadJSON(w http.ResponseWriter, r *http.Request, v any) bool {
	dec := json.NewDecoder(http.MaxBytesReader(w, r.Body, 16<<10))
	dec.DisallowUnknownFields()
	if err := dec.Decode(v); err != nil {
		Invalid("Check the details and try again").Write(w)
		return false
	}
	return true
}

// Tidy trims a text and turns every run of spaces into one.
func Tidy(s *string) {
	if s != nil {
		*s = strings.Join(strings.Fields(*s), " ")
	}
}

// Fits reports whether a text can be stored and has min to max characters.
func Fits(s string, min, max int) bool {
	n := utf8.RuneCountInString(s)
	return utf8.ValidString(s) && !strings.ContainsRune(s, 0) && n >= min && n <= max
}

// Single reads one row. No row also covers a row that belongs to someone else.
func Single[T any](rows pgx.Rows, err error) (T, error) {
	if err != nil {
		var none T
		return none, err
	}
	v, err := pgx.CollectExactlyOneRow(rows, pgx.RowToStructByPos[T])
	if errors.Is(err, pgx.ErrNoRows) {
		err = ErrNotFound
	}
	return v, err
}
