package account

import (
	"regexp"
	"strings"
	"unicode/utf8"

	"parkinglagbe/internal/platform"
)

// ProfileChange and VehicleChange hold what a request may set. A field that is left
// out is nil and stays as it is. An empty text clears an optional field.
type ProfileChange struct {
	FullName *string `json:"full_name"`
	Phone    *string `json:"phone"`
}

type VehicleChange struct {
	VehicleType        *string `json:"vehicle_type"`
	RegistrationNumber *string `json:"registration_number"`
	Brand              *string `json:"brand"`
	Model              *string `json:"model"`
	Color              *string `json:"color"`
}

func invalid(message string) *platform.Problem {
	return &platform.Problem{Status: 422, Code: "invalid_input", Message: message}
}

var (
	mobile     = regexp.MustCompile(`^(?:\+?88)?(01[3-9][0-9]{8})$`)
	separators = strings.NewReplacer(" ", "", "-", "")
	types      = map[string]bool{"car": true, "suv": true, "motorcycle": true, "other": true}
)

// tidy trims a text and turns every run of spaces into one.
func tidy(s *string) {
	if s != nil {
		*s = strings.Join(strings.Fields(*s), " ")
	}
}

// ok reports whether a text is stored safely and has min to max characters.
func ok(s string, min, max int) bool {
	n := utf8.RuneCountInString(s)
	return utf8.ValidString(s) && !strings.ContainsRune(s, 0) && n >= min && n <= max
}

func (c *ProfileChange) check() *platform.Problem {
	tidy(c.FullName)
	if c.FullName != nil && !ok(*c.FullName, 1, 120) {
		return invalid("Enter your name, up to 120 characters")
	}
	if c.Phone != nil {
		if *c.Phone = separators.Replace(*c.Phone); *c.Phone != "" {
			m := mobile.FindStringSubmatch(*c.Phone)
			if m == nil {
				return invalid("Enter a Bangladeshi mobile number, such as 01712345678")
			}
			*c.Phone = "+88" + m[1]
		}
	}
	return nil
}

// check also makes registration numbers comparable, so that one vehicle is not
// saved twice. isNew asks for the fields that a new vehicle needs.
func (c *VehicleChange) check(isNew bool) *platform.Problem {
	if (isNew || c.VehicleType != nil) && (c.VehicleType == nil || !types[*c.VehicleType]) {
		return invalid("Choose a vehicle type")
	}
	tidy(c.RegistrationNumber)
	if (isNew || c.RegistrationNumber != nil) && (c.RegistrationNumber == nil || !ok(*c.RegistrationNumber, 1, 40)) {
		return invalid("Enter the registration number, up to 40 characters")
	}
	if c.RegistrationNumber != nil {
		*c.RegistrationNumber = strings.ToUpper(*c.RegistrationNumber)
	}
	for _, s := range []*string{c.Brand, c.Model, c.Color} {
		tidy(s)
		if s != nil && !ok(*s, 0, 60) {
			return invalid("Brand, model and colour can have up to 60 characters")
		}
	}
	return nil
}
