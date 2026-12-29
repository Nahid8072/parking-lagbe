package account

import (
	"regexp"
	"strings"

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

var (
	mobile     = regexp.MustCompile(`^(?:\+?88)?(01[3-9][0-9]{8})$`)
	separators = strings.NewReplacer(" ", "", "-", "")
	types      = map[string]bool{"car": true, "suv": true, "motorcycle": true, "other": true}
)

func (c *ProfileChange) check() *platform.Problem {
	platform.Tidy(c.FullName)
	if c.FullName != nil && !platform.Fits(*c.FullName, 1, 120) {
		return platform.Invalid("Enter your name, up to 120 characters")
	}
	if c.Phone != nil {
		if *c.Phone = separators.Replace(*c.Phone); *c.Phone != "" {
			m := mobile.FindStringSubmatch(*c.Phone)
			if m == nil {
				return platform.Invalid("Enter a Bangladeshi mobile number, such as 01712345678")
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
		return platform.Invalid("Choose a vehicle type")
	}
	platform.Tidy(c.RegistrationNumber)
	if (isNew || c.RegistrationNumber != nil) && (c.RegistrationNumber == nil || !platform.Fits(*c.RegistrationNumber, 1, 40)) {
		return platform.Invalid("Enter the registration number, up to 40 characters")
	}
	if c.RegistrationNumber != nil {
		*c.RegistrationNumber = strings.ToUpper(*c.RegistrationNumber)
	}
	for _, s := range []*string{c.Brand, c.Model, c.Color} {
		platform.Tidy(s)
		if s != nil && !platform.Fits(*s, 0, 60) {
			return platform.Invalid("Brand, model and colour can have up to 60 characters")
		}
	}
	return nil
}
