-- Step 8: what booking-service may see of garages, customers and vehicles.

-- Also closed garages, because a booking outlives them. Only takes_bookings ones can be booked.
create view booking.v_garage as
  select g.id, g.owner_id, g.name, g.address, g.area, g.district, g.latitude, g.longitude,
         g.price_per_hour, g.total_spaces, g.vehicle_type, g.open_time, g.close_time,
         g.is_active and not g.is_suspended as takes_bookings,
         (select i.storage_path from garage.garage_images i where i.garage_id = g.id and i.is_primary) as image_path
  from garage.garages g;

-- A booking with the names that belong to it. The name of a customer is visible only through
-- a booking, and nothing else about them is: no phone number and no email address.
create view booking.v_booking as
  select b.id, b.user_id, b.garage_id, b.start_time, b.end_time, b.hourly_rate, b.billable_hours,
         b.total_price, b.currency, b.status, b.payment_status, b.payment_deadline, b.created_at,
         g.owner_id, g.name as garage_name, g.address as garage_address, g.area as garage_area,
         g.district as garage_district, g.latitude, g.longitude, g.image_path,
         p.full_name as customer_name, v.registration_number as vehicle_number, v.vehicle_type
  from booking.bookings b
  join booking.v_garage g on g.id = b.garage_id
  join account.profiles p on p.id = b.user_id
  left join account.vehicles v on v.id = b.vehicle_id;

grant select on booking.v_garage, booking.v_booking to svc_booking;

-- An owner's list, past bookings included. bookings_capacity_idx has only the active ones.
create index bookings_garage_idx on booking.bookings (garage_id, start_time desc);

-- A garage is for one kind of vehicle, and the search already keeps to that.
-- Runs after bookings_guard, which refuses a vehicle of someone else.
create function booking.guard_vehicle() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
       select 1 from account.vehicles v join garage.garages g on g.vehicle_type = v.vehicle_type
       where v.id = new.vehicle_id and g.id = new.garage_id) then
    raise exception 'garage is not for this kind of vehicle' using errcode = 'PL009';
  end if;
  return new;
end $$;
revoke execute on function booking.guard_vehicle() from public;
create trigger bookings_vehicle before insert on booking.bookings
  for each row when (new.vehicle_id is not null) execute function booking.guard_vehicle();
