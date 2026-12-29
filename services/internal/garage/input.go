package garage

import (
	"regexp"
	"strings"

	"parkinglagbe/internal/platform"
)

// Change holds what an owner may set. A field that is left out is nil and stays as it
// is. An empty text clears an optional field.
type Change struct {
	Name         *string   `json:"name"`
	Address      *string   `json:"address"`
	Division     *string   `json:"division"`
	District     *string   `json:"district"`
	Area         *string   `json:"area"`
	Landmark     *string   `json:"landmark"`
	PostalCode   *string   `json:"postal_code"`
	Latitude     *float64  `json:"latitude"`
	Longitude    *float64  `json:"longitude"`
	PricePerHour *string   `json:"price_per_hour"`
	TotalSpaces  *int      `json:"total_spaces"`
	VehicleType  *string   `json:"vehicle_type"`
	OpenTime     *string   `json:"open_time"`
	CloseTime    *string   `json:"close_time"`
	Description  *string   `json:"description"`
	IsActive     *bool     `json:"is_active"`
	AmenityIDs   *[]string `json:"amenity_ids"`
	ImagePath    *string   `json:"image_path"`
}

var (
	vehicleTypes = map[string]bool{"car": true, "suv": true, "motorcycle": true, "other": true}
	price        = regexp.MustCompile(`^[0-9]{1,5}(\.[0-9]{1,2})?$`)
	clock        = regexp.MustCompile(`^(([01][0-9]|2[0-3]):[0-5][0-9]|24:00)$`)
	postalCode   = regexp.MustCompile(`^([0-9]{4})?$`)
	uuid         = regexp.MustCompile(`^[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}$`)
	// The website also uploads <name>-small.<type>, for lists, next to this one.
	imageName = regexp.MustCompile(`^[0-9a-f]{32}\.(webp|jpg)$`)
)

// A box around Bangladesh. It catches a mixed-up latitude and longitude.
const south, north, west, east = 20.5, 26.7, 88.0, 92.7

const badHours = "Check opening and closing times"

// check uses the words of PRD 26.2. isNew asks for the fields that a new garage needs.
// An image must be in the folder of the caller, because only they can write there.
func (c *Change) check(isNew bool, userID string) *platform.Problem {
	for _, s := range []*string{c.Name, c.Address, c.Division, c.District, c.Area, c.Landmark, c.PostalCode} {
		platform.Tidy(s)
	}
	if c.Description != nil {
		*c.Description = strings.TrimSpace(*c.Description) // its line breaks stay
	}
	for _, f := range []struct {
		value    *string
		required bool
		min, max int
		message  string
	}{
		{c.Name, true, 2, 120, "Enter a garage name"},
		{c.District, true, 1, 60, "Choose a district"},
		{c.Area, true, 1, 120, "Enter the area"},
		{c.Address, true, 1, 300, "Enter the full address"},
		{c.Division, false, 0, 60, "Choose a division"},
		{c.Landmark, false, 0, 200, "A landmark can have up to 200 characters"},
		{c.Description, false, 0, 1000, "A description can have up to 1000 characters"},
	} {
		if missing := f.value == nil; missing && f.required && isNew || !missing && !platform.Fits(*f.value, f.min, f.max) {
			return platform.Invalid(f.message)
		}
	}
	if c.PostalCode != nil && !postalCode.MatchString(*c.PostalCode) {
		return platform.Invalid("A postal code has 4 digits")
	}
	if (isNew || c.VehicleType != nil) && (c.VehicleType == nil || !vehicleTypes[*c.VehicleType]) {
		return platform.Invalid("Choose a vehicle type")
	}
	if (c.Latitude == nil) != (c.Longitude == nil) || isNew && c.Latitude == nil {
		return platform.Invalid("Select the garage location")
	}
	if c.Latitude != nil && (*c.Latitude < south || *c.Latitude > north || *c.Longitude < west || *c.Longitude > east) {
		return platform.Invalid("Select a location in Bangladesh")
	}
	if (isNew || c.PricePerHour != nil) && (c.PricePerHour == nil || !price.MatchString(*c.PricePerHour) || strings.Trim(*c.PricePerHour, "0.") == "") {
		return platform.Invalid("Enter a valid hourly price")
	}
	if (isNew || c.TotalSpaces != nil) && (c.TotalSpaces == nil || *c.TotalSpaces < 1) {
		return platform.Invalid("Enter at least one parking space")
	}
	if c.TotalSpaces != nil && *c.TotalSpaces > 9999 {
		return platform.Invalid("Enter at most 9999 parking spaces")
	}
	// Whether closing is later than opening is checked by the table, which knows both.
	for _, t := range []*string{c.OpenTime, c.CloseTime} {
		if isNew && t == nil || t != nil && !clock.MatchString(*t) {
			return platform.Invalid(badHours)
		}
	}
	if c.AmenityIDs != nil {
		if len(*c.AmenityIDs) > 50 {
			return platform.Invalid(badAmenity)
		}
		for _, id := range *c.AmenityIDs {
			if !uuid.MatchString(id) {
				return platform.Invalid(badAmenity)
			}
		}
	}
	if isNew && c.ImagePath == nil {
		return platform.Invalid("Add a photo of the garage")
	}
	if c.ImagePath != nil {
		name, own := strings.CutPrefix(*c.ImagePath, userID+"/")
		if !own || !imageName.MatchString(name) {
			return platform.Invalid("Image upload failed. Try again")
		}
	}
	return nil
}
