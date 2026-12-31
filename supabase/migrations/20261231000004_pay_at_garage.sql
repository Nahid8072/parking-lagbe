-- Step 10B: a driver books now and pays the owner at the garage.
-- 'paid' keeps its meaning: SSLCommerz confirmed the money. What an owner says is 'paid_at_garage'.

alter table garage.garages add column pay_at_garage boolean not null default false;   -- the owner's switch
grant update (pay_at_garage) on garage.garages to svc_garage;

alter table booking.bookings
  add column payment_method text not null default 'online' check (payment_method in ('online', 'garage')),
  add column arrived_at     timestamptz,                               -- the owner said that the driver is here
  add column no_show_at     timestamptz,                               -- nobody came, so the space was given free
  add column garage_paid_at timestamptz,                               -- the owner said that the money is here
  add column garage_paid_by uuid references account.profiles(id),
  drop constraint bookings_payment_status_check,
  add constraint bookings_payment_status_check check (case payment_method
    when 'garage' then payment_status in ('pending', 'paid_at_garage')
    else payment_status in ('pending', 'paid', 'failed', 'refunded', 'partially_refunded') end),
  add constraint bookings_garage_paid_check check ((payment_status = 'paid_at_garage') = (garage_paid_at is not null and garage_paid_by is not null));

-- One booking at a time that a driver still has to pay at a garage.
create unique index one_unpaid_garage_booking on booking.bookings (user_id)
  where payment_method = 'garage' and payment_status = 'pending' and status in ('confirmed', 'in_progress');
create index bookings_no_show_idx on booking.bookings (user_id, no_show_at) where no_show_at is not null;

-- The rules in one place. A space waits this long for a driver who pays at the garage.
create function booking.arrive_by(p_start timestamptz, p_end timestamptz) returns timestamptz
language sql immutable set search_path = '' as $$ select least(p_start + interval '30 minutes', p_end) $$;

create function booking.too_many_no_shows(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select count(*) >= 2 from booking.bookings where user_id = p_user and no_show_at > now() - interval '90 days'
$$;
revoke execute on function booking.arrive_by, booking.too_many_no_shows from public;
grant execute on function booking.arrive_by, booking.too_many_no_shows to svc_booking;

create or replace function booking.guard_booking() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  g record;
  day date;
  takes_space boolean := new.status in ('pending_payment','confirmed','in_progress');
begin
  if tg_op = 'UPDATE' then
    if (new.garage_id, new.user_id, new.start_time, new.end_time, new.hourly_rate, new.total_price, new.payment_method)
       is distinct from
       (old.garage_id, old.user_id, old.start_time, old.end_time, old.hourly_rate, old.total_price, old.payment_method) then
      raise exception 'booking terms are fixed' using errcode = 'PL001';
    end if;
    if new.status = old.status then return new; end if;
    if (old.status, new.status) not in (
      ('pending_payment','confirmed'), ('pending_payment','cancelled'), ('pending_payment','expired'),
      ('confirmed','in_progress'), ('confirmed','completed'), ('confirmed','cancelled'),
      ('in_progress','completed'), ('in_progress','cancelled'),
      ('expired','confirmed'),              -- late payment; capacity is checked again below
      ('confirmed','expired'), ('in_progress','expired'),    -- a no-show
      ('expired','in_progress'), ('expired','completed')     -- not a no-show after all
    ) then
      raise exception 'illegal status change % -> %', old.status, new.status using errcode = 'PL001';
    end if;
    if new.status = 'confirmed' and new.payment_status <> 'paid' then
      raise exception 'cannot confirm an unpaid booking' using errcode = 'PL001';
    end if;
    if new.status = 'expired' and old.status <> 'pending_payment' and not (
         new.payment_method = 'garage' and new.payment_status = 'pending' and new.arrived_at is null
         and new.no_show_at is not null and booking.arrive_by(new.start_time, new.end_time) <= now()) then
      raise exception 'not a no-show' using errcode = 'PL001';
    end if;
    if old.status = 'expired' and new.status in ('in_progress', 'completed') and not (
         new.payment_method = 'garage' and old.no_show_at is not null and new.no_show_at is null and new.arrived_at is not null) then
      raise exception 'was not a no-show' using errcode = 'PL001';
    end if;
    -- Moving between statuses that already hold the space needs no new check,
    -- except when the hold has lapsed.
    if not takes_space or old.status in ('confirmed','in_progress')
       or (old.status = 'pending_payment' and old.payment_deadline > now()) then
      return new;
    end if;
  elsif new.status <> (case new.payment_method when 'garage' then 'confirmed' else 'pending_payment' end)
        or new.payment_status <> 'pending' or new.arrived_at is not null or new.no_show_at is not null then
    raise exception 'bookings start as pending_payment, or confirmed when paid at the garage' using errcode = 'PL001';
  end if;

  -- The lock comes first. Under READ COMMITTED the reads below then see
  -- everything that the previous lock holder committed.
  perform booking.lock_garage(new.garage_id);

  select * into g from garage.garages where id = new.garage_id;
  if tg_op = 'INSERT' then
    if new.start_time <= now() then
      raise exception 'start time is in the past' using errcode = 'PL007';
    end if;
    if new.vehicle_id is not null and not exists (
         select 1 from account.vehicles where id = new.vehicle_id and user_id = new.user_id) then
      raise exception 'not your vehicle' using errcode = 'PL008';
    end if;
    if g.id is null or not g.is_active or g.is_suspended then
      raise exception 'garage is not open for booking' using errcode = 'PL002';
    end if;
    if new.payment_method = 'garage' then
      if not g.pay_at_garage then
        raise exception 'garage takes no payment on the spot' using errcode = 'PL010';
      end if;
      if booking.too_many_no_shows(new.user_id) then
        raise exception 'too many no-shows' using errcode = 'PL011';
      end if;
    end if;
    day := (new.start_time at time zone 'Asia/Dhaka')::date;
    if new.start_time at time zone 'Asia/Dhaka' < day + g.open_time
       or new.end_time at time zone 'Asia/Dhaka' > day + g.close_time then
      raise exception 'outside operating hours' using errcode = 'PL003';
    end if;
  end if;
  if new.end_time <= now()
     or booking.peak_usage(new.garage_id, new.start_time, new.end_time, new.id) >= g.total_spaces then
    raise exception 'no space for this period' using errcode = 'PL004';
  end if;
  return new;
end $$;

-- As before, and the driver's page also hears when the owner presses a button.
create or replace function booking.after_status_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.status = old.status then
    if (new.payment_status, new.arrived_at) is distinct from (old.payment_status, old.arrived_at) then
      perform realtime.send(jsonb_build_object('booking_id', new.id, 'status', new.status),
                            'booking_changed', 'user:' || new.user_id, true);
    end if;
    return null;
  end if;
  insert into booking.booking_status_history (booking_id, previous_status, new_status, changed_by, reason)
  values (new.id, case when tg_op = 'UPDATE' then old.status end, new.status,
          nullif(current_setting('app.actor', true), '')::uuid,
          case when new.status = 'expired' and new.no_show_at is not null then 'no-show' else new.cancellation_reason end);
  insert into booking.outbox (topic, payload) values ('booking.' || new.status, jsonb_build_object(
    'booking_id', new.id, 'user_id', new.user_id, 'garage_id', new.garage_id,
    'payment_status', new.payment_status, 'payment_method', new.payment_method, 'no_show', new.no_show_at is not null));
  perform realtime.send(jsonb_build_object('booking_id', new.id, 'status', new.status),
                        'booking_changed', 'user:' || new.user_id, true);
  perform realtime.send(jsonb_build_object('garage_id', new.garage_id),
                        'availability_changed', 'garage:' || new.garage_id, true);
  return null;
end $$;

create or replace view booking.v_garage as
  select g.id, g.owner_id, g.name, g.address, g.area, g.district, g.latitude, g.longitude,
         g.price_per_hour, g.total_spaces, g.vehicle_type, g.open_time, g.close_time,
         g.is_active and not g.is_suspended as takes_bookings,
         (select i.storage_path from garage.garage_images i where i.garage_id = g.id and i.is_primary) as image_path,
         g.pay_at_garage
  from garage.garages g;

create or replace view booking.v_booking as
  select b.id, b.user_id, b.garage_id, b.start_time, b.end_time, b.hourly_rate, b.billable_hours,
         b.total_price, b.currency, b.status, b.payment_status, b.payment_deadline, b.created_at,
         g.owner_id, g.name as garage_name, g.address as garage_address, g.area as garage_area,
         g.district as garage_district, g.latitude, g.longitude, g.image_path,
         p.full_name as customer_name, v.registration_number as vehicle_number, v.vehicle_type,
         b.paid_payment_id, r.rating as review_rating, r.comment as review_comment,
         b.payment_method, b.arrived_at is not null as arrived, b.no_show_at is not null as no_show,
         -- Until then the space waits for the driver. Null when it does not depend on that.
         case when w.waiting then booking.arrive_by(b.start_time, b.end_time) end as arrive_by,
         -- The owner's two buttons work from an hour before the start until a day after the end.
         w.open_to_owner and b.arrived_at is null and (w.waiting or b.no_show_at is not null) as can_record_arrival,
         w.open_to_owner as can_record_payment
  from booking.bookings b
  join booking.v_garage g on g.id = b.garage_id
  join account.profiles p on p.id = b.user_id
  left join account.vehicles v on v.id = b.vehicle_id
  left join garage.reviews r on r.booking_id = b.id,
  lateral (select
    b.payment_method = 'garage' and b.payment_status = 'pending' and b.arrived_at is null
      and b.status in ('confirmed', 'in_progress') as waiting,
    b.payment_method = 'garage' and b.payment_status = 'pending' and b.status <> 'cancelled'
      and now() between b.start_time - interval '1 hour' and b.end_time + interval '24 hours' as open_to_owner) w;

-- Someone who parked and paid the owner can write a review too.
create or replace view garage.v_booking as
  select id, user_id, garage_id, status = 'completed' and payment_status in ('paid', 'paid_at_garage') as can_be_reviewed
  from booking.bookings;
create or replace function garage.guard_review() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from booking.bookings b
                 where b.id = new.booking_id and b.user_id = new.user_id and b.garage_id = new.garage_id
                   and b.status = 'completed' and b.payment_status in ('paid', 'paid_at_garage')) then
    raise exception 'booking is not eligible for a review' using errcode = 'PL006';
  end if;
  return new;
end $$;
