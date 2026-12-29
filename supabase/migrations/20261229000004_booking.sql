create table booking.bookings (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references account.profiles(id),
  garage_id           uuid not null references garage.garages(id),
  vehicle_id          uuid references account.vehicles(id) on delete set null,
  start_time          timestamptz not null,
  end_time            timestamptz not null,
  hourly_rate         numeric(10,2) not null check (hourly_rate > 0),
  billable_hours      numeric(10,2) not null check (billable_hours > 0),
  total_price         numeric(10,2) not null check (total_price >= 0),
  currency            text not null default 'BDT' check (currency = 'BDT'),
  status              text not null default 'pending_payment' check (status in
                      ('pending_payment','confirmed','in_progress','completed','cancelled','expired')),
  payment_status      text not null default 'pending' check (payment_status in
                      ('pending','paid','failed','refunded','partially_refunded')),
  payment_deadline    timestamptz not null,
  idempotency_key     text not null,
  paid_payment_id     uuid,               -- which payment confirmed this booking
  cancelled_at        timestamptz,
  expired_at          timestamptz,
  completed_at        timestamptz,
  cancellation_reason text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  check (end_time > start_time),
  check (payment_deadline <= start_time),
  unique (user_id, idempotency_key)
);
create index bookings_capacity_idx on booking.bookings (garage_id, start_time, end_time)
  where status in ('pending_payment','confirmed','in_progress');
create index bookings_user_idx     on booking.bookings (user_id, start_time desc);
create index bookings_deadline_idx on booking.bookings (payment_deadline) where status = 'pending_payment';
create index bookings_end_idx      on booking.bookings (end_time) where status in ('confirmed','in_progress');
create trigger bookings_touch before update on booking.bookings
  for each row execute function account.touch_updated_at();

create table booking.booking_status_history (
  id              bigint generated always as identity primary key,
  booking_id      uuid not null references booking.bookings(id),
  previous_status text,
  new_status      text not null,
  changed_by      uuid,               -- null means the system did it
  reason          text,
  created_at      timestamptz not null default now()
);

create table booking.outbox (
  id           bigint generated always as identity primary key,
  topic        text not null,
  payload      jsonb not null,
  created_at   timestamptz not null default now(),
  published_at timestamptz
);
create index outbox_unpublished on booking.outbox (id) where published_at is null;

-- The largest number of spaces in use at any one moment inside [p_from, p_to).
-- Usage only rises when a booking starts, so checking p_from and every
-- start inside the window is enough.
create function booking.peak_usage(p_garage uuid, p_from timestamptz, p_to timestamptz, p_exclude uuid default null)
returns integer language sql stable security definer set search_path = '' as $$
  with active as (
    select start_time, end_time from booking.bookings
    where garage_id = p_garage
      and id is distinct from p_exclude
      and start_time < p_to and end_time > p_from
      and (status in ('confirmed','in_progress')
           or (status = 'pending_payment' and payment_deadline > now()))
  ), moments as (
    select p_from as t union select start_time from active where start_time > p_from
  )
  select coalesce(max(n), 0)::int from (
    select count(a.start_time) as n
    from moments m left join active a on a.start_time <= m.t and a.end_time > m.t
    group by m.t
  ) s
$$;

-- All writers that can change capacity for a garage queue on this lock.
create function booking.lock_garage(p_garage uuid) returns void
language sql security definer set search_path = '' as $$
  select pg_advisory_xact_lock(hashtextextended('garage:' || p_garage::text, 0))
$$;

create function booking.guard_booking() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  g record;
  day date;
  takes_space boolean := new.status in ('pending_payment','confirmed','in_progress');
begin
  if tg_op = 'UPDATE' then
    if (new.garage_id, new.user_id, new.start_time, new.end_time, new.hourly_rate, new.total_price)
       is distinct from
       (old.garage_id, old.user_id, old.start_time, old.end_time, old.hourly_rate, old.total_price) then
      raise exception 'booking terms are fixed' using errcode = 'PL001';
    end if;
    if new.status = old.status then return new; end if;
    if (old.status, new.status) not in (
      ('pending_payment','confirmed'), ('pending_payment','cancelled'), ('pending_payment','expired'),
      ('confirmed','in_progress'), ('confirmed','completed'), ('confirmed','cancelled'),
      ('in_progress','completed'), ('in_progress','cancelled'),
      ('expired','confirmed')               -- late payment; capacity is checked again below
    ) then
      raise exception 'illegal status change % -> %', old.status, new.status using errcode = 'PL001';
    end if;
    if new.status = 'confirmed' and new.payment_status <> 'paid' then
      raise exception 'cannot confirm an unpaid booking' using errcode = 'PL001';
    end if;
    -- Moving between statuses that already hold the space needs no new check,
    -- except when the hold has lapsed.
    if not takes_space or old.status in ('confirmed','in_progress')
       or (old.status = 'pending_payment' and old.payment_deadline > now()) then
      return new;
    end if;
  elsif new.status <> 'pending_payment' then
    raise exception 'bookings start as pending_payment' using errcode = 'PL001';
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
create trigger bookings_guard before insert or update on booking.bookings
  for each row execute function booking.guard_booking();

-- History, outbox event and realtime push, all in the same transaction.
create function booking.after_status_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.status = old.status then return null; end if;
  insert into booking.booking_status_history (booking_id, previous_status, new_status, changed_by, reason)
  values (new.id, case when tg_op = 'UPDATE' then old.status end, new.status,
          nullif(current_setting('app.actor', true), '')::uuid, new.cancellation_reason);
  insert into booking.outbox (topic, payload) values ('booking.' || new.status, jsonb_build_object(
    'booking_id', new.id, 'user_id', new.user_id, 'garage_id', new.garage_id,
    'payment_status', new.payment_status));
  perform realtime.send(jsonb_build_object('booking_id', new.id, 'status', new.status),
                        'booking_changed', 'user:' || new.user_id, true);
  perform realtime.send(jsonb_build_object('garage_id', new.garage_id),
                        'availability_changed', 'garage:' || new.garage_id, true);
  return null;
end $$;
create trigger bookings_after after insert or update on booking.bookings
  for each row execute function booking.after_status_change();

-- An owner may not cut capacity below what is already booked.
create function garage.guard_capacity() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.total_spaces < old.total_spaces then
    perform booking.lock_garage(new.id);
    if booking.peak_usage(new.id, now(), 'infinity') > new.total_spaces then
      raise exception 'existing bookings need more spaces' using errcode = 'PL005';
    end if;
  end if;
  return new;
end $$;
create trigger garages_capacity before update of total_spaces on garage.garages
  for each row execute function garage.guard_capacity();
