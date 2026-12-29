create table garage.reviews (
  id         uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references booking.bookings(id),
  garage_id  uuid not null references garage.garages(id),
  user_id    uuid not null references account.profiles(id),
  rating     integer not null check (rating between 1 and 5),
  comment    text check (length(comment) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index reviews_garage_idx on garage.reviews (garage_id, created_at desc);

create function garage.guard_review() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from booking.bookings b
                 where b.id = new.booking_id and b.user_id = new.user_id and b.garage_id = new.garage_id
                   and b.status = 'completed' and b.payment_status = 'paid') then
    raise exception 'booking is not eligible for a review' using errcode = 'PL006';
  end if;
  return new;
end $$;
create trigger reviews_guard before insert or update on garage.reviews
  for each row execute function garage.guard_review();

create function garage.refresh_rating() returns trigger
language plpgsql security definer set search_path = '' as $$
declare gid uuid;
begin
  -- Sorted, so two transactions can never take the row locks in opposite order.
  for gid in select distinct x from unnest(array[
      case when tg_op <> 'INSERT' then old.garage_id end,
      case when tg_op <> 'DELETE' then new.garage_id end]) x where x is not null order by x
  loop
    perform 1 from garage.garages where id = gid for no key update;
    update garage.garages g set (avg_rating, review_count) =
      (select coalesce(round(avg(rating), 2), 0), count(*) from garage.reviews where garage_id = gid)
    where g.id = gid;
  end loop;
  return null;
end $$;
create trigger reviews_rating after insert or update or delete on garage.reviews
  for each row execute function garage.refresh_rating();

create table payment.payments (
  id                uuid primary key default gen_random_uuid(),   -- sent to the gateway as tran_id
  booking_id        uuid not null references booking.bookings(id),
  user_id           uuid not null references account.profiles(id),
  provider          text not null,
  gateway_reference text,
  amount            numeric(10,2) not null check (amount > 0),
  currency          text not null default 'BDT' check (currency = 'BDT'),
  status            text not null default 'pending' check (status in
                    ('pending','paid','failed','refunded','partially_refunded')),
  paid_at           timestamptz,
  refunded_amount   numeric(10,2) not null default 0 check (refunded_amount between 0 and amount),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (provider, gateway_reference)
);
create index payments_booking_idx on payment.payments (booking_id);
create trigger payments_touch before update on payment.payments
  for each row execute function account.touch_updated_at();

-- Every callback, exactly as received, for audit and reconciliation.
create table payment.payment_events (
  id          bigint generated always as identity primary key,
  payment_id  uuid references payment.payments(id),
  kind        text not null,
  payload     jsonb not null,
  received_at timestamptz not null default now()
);
create table payment.outbox (like booking.outbox including all);

create table notify.notifications (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references account.profiles(id),
  title        text not null,
  message      text not null,
  type         text not null,
  reference_id uuid,
  is_read      boolean not null default false,
  dedupe_key   text not null unique,
  created_at   timestamptz not null default now()
);
create index notifications_user_idx on notify.notifications (user_id, is_read, created_at desc);
create table notify.push_tokens (
  token      text primary key,
  user_id    uuid not null references account.profiles(id),
  platform   text not null check (platform in ('android','ios')),
  updated_at timestamptz not null default now()
);
