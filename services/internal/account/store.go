package account

import (
	"context"
	"errors"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"parkinglagbe/internal/platform"
)

type Profile struct {
	ID        string  `json:"id"`
	FullName  string  `json:"full_name"`
	Phone     *string `json:"phone"`
	Role      string  `json:"role"`
	AvatarURL *string `json:"avatar_url"`
}

type Vehicle struct {
	ID                 string  `json:"id"`
	VehicleType        string  `json:"vehicle_type"`
	RegistrationNumber string  `json:"registration_number"`
	Brand              *string `json:"brand"`
	Model              *string `json:"model"`
	Color              *string `json:"color"`
}

type Store struct{ DB *pgxpool.Pool }

const (
	profileColumns = `id::text, full_name, phone, role, avatar_url`
	vehicleColumns = `id::text, vehicle_type, registration_number, brand, model, color`
)

// single reads one row. No row also covers a row that belongs to someone else.
func single[T any](rows pgx.Rows, err error) (T, error) {
	if err != nil {
		var none T
		return none, err
	}
	v, err := pgx.CollectExactlyOneRow(rows, pgx.RowToStructByPos[T])
	if errors.Is(err, pgx.ErrNoRows) {
		err = platform.ErrNotFound
	}
	return v, err
}

func (s *Store) Profile(ctx context.Context, userID string) (Profile, error) {
	return single[Profile](s.DB.Query(ctx, `select `+profileColumns+` from account.profiles where id = $1::uuid`, userID))
}

func (s *Store) ChangeProfile(ctx context.Context, userID string, c ProfileChange) (Profile, error) {
	return single[Profile](s.DB.Query(ctx, `
		update account.profiles set
			full_name = coalesce($2::text, full_name),
			phone     = case when $3::text is null then phone else nullif($3::text, '') end
		where id = $1::uuid returning `+profileColumns, userID, c.FullName, c.Phone))
}

func (s *Store) Vehicles(ctx context.Context, userID string) ([]Vehicle, error) {
	rows, err := s.DB.Query(ctx, `select `+vehicleColumns+` from account.vehicles where user_id = $1::uuid order by created_at, id`, userID)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, pgx.RowToStructByPos[Vehicle])
}

func (s *Store) Vehicle(ctx context.Context, userID, id string) (Vehicle, error) {
	return single[Vehicle](s.DB.Query(ctx, `select `+vehicleColumns+` from account.vehicles where id = $2::uuid and user_id = $1::uuid`, userID, id))
}

func (s *Store) AddVehicle(ctx context.Context, userID string, c VehicleChange) (Vehicle, error) {
	return single[Vehicle](s.DB.Query(ctx, `
		insert into account.vehicles (user_id, vehicle_type, registration_number, brand, model, color)
		values ($1::uuid, $2::text, $3::text, nullif($4::text, ''), nullif($5::text, ''), nullif($6::text, ''))
		returning `+vehicleColumns, userID, c.VehicleType, c.RegistrationNumber, c.Brand, c.Model, c.Color))
}

func (s *Store) ChangeVehicle(ctx context.Context, userID, id string, c VehicleChange) (Vehicle, error) {
	return single[Vehicle](s.DB.Query(ctx, `
		update account.vehicles set
			vehicle_type        = coalesce($3::text, vehicle_type),
			registration_number = coalesce($4::text, registration_number),
			brand = case when $5::text is null then brand else nullif($5::text, '') end,
			model = case when $6::text is null then model else nullif($6::text, '') end,
			color = case when $7::text is null then color else nullif($7::text, '') end
		where id = $2::uuid and user_id = $1::uuid returning `+vehicleColumns,
		userID, id, c.VehicleType, c.RegistrationNumber, c.Brand, c.Model, c.Color))
}

func (s *Store) DeleteVehicle(ctx context.Context, userID, id string) error {
	tag, err := s.DB.Exec(ctx, `delete from account.vehicles where id = $2::uuid and user_id = $1::uuid`, userID, id)
	if err == nil && tag.RowsAffected() == 0 {
		err = platform.ErrNotFound
	}
	return err
}
