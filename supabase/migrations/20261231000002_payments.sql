-- Step 9: payments through SSLCommerz, and refunds.

alter table payment.payments
  -- What the gateway knows this payment by. It allows 30 characters, and a UUID has 36.
  add column tran_id text not null generated always as (left(replace(id::text, '-', ''), 30)) stored unique,
  add column is_test boolean not null default false,   -- made in the sandbox: no real money
  add column checked_at timestamptz,                   -- when the gateway was last asked about it
  -- The gateway has money, but not as expected. A person decides, then sets reviewed_at.
  add column review_reason text,
  add column reviewed_at timestamptz;
create index payments_open_idx on payment.payments (created_at) where status in ('pending', 'failed');
create index payment_events_payment_idx on payment.payment_events (payment_id);

-- One row per payment, so a payment can never be refunded twice.
create table payment.refunds (
  id                uuid primary key default gen_random_uuid(),
  payment_id        uuid not null unique references payment.payments(id),
  amount            numeric(10,2) not null check (amount > 0),
  reason            text not null,                     -- the event that asked for it
  -- waiting -> sending -> accepted -> done. A refund that is not surely unsent never goes back
  -- to waiting by itself: it becomes failed, and a person looks at it.
  status            text not null default 'waiting' check (status in
                    ('waiting','sending','accepted','done','failed')),
  gateway_reference text,                              -- refund_ref_id
  attempts          integer not null default 0,
  last_error        text,
  checked_at        timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index refunds_open_idx on payment.refunds (created_at) where status in ('waiting', 'sending', 'accepted');
create trigger refunds_touch before update on payment.refunds
  for each row execute function account.touch_updated_at();
alter table payment.refunds enable row level security;
create policy svc on payment.refunds for all to svc_payment using (true) with check (true);
grant select, insert, update on payment.refunds to svc_payment;

-- The refund rule, decided on 2026-12-31: all of it back until the booking starts.
create view payment.v_refundable_booking as
  select id from booking.bookings
  where status = 'cancelled' and payment_status = 'paid' and cancelled_at <= start_time;

-- The gateway asks for these three about the person who pays. Nobody else is visible here.
create view payment.v_payer as
  select p.id, p.full_name, p.phone, u.email
  from account.profiles p join auth.users u on u.id = p.id
  where exists (select 1 from payment.v_payable_booking b where b.user_id = p.id);

grant select on payment.v_refundable_booking, payment.v_payer to svc_payment;

-- The list for a person. See "Payments that need a person" in the README.
create view payment.v_needs_person as
  select 'payment' as kind, id as payment_id, booking_id, tran_id, amount, is_test, review_reason as problem, created_at
  from payment.payments where review_reason is not null and reviewed_at is null
  union all
  select 'refund', p.id, p.booking_id, p.tran_id, r.amount, p.is_test, r.last_error, r.created_at
  from payment.refunds r join payment.payments p on p.id = r.payment_id where r.status = 'failed';

-- The website shows "booked" only when this very payment confirmed the booking.
create or replace view booking.v_booking as
  select b.id, b.user_id, b.garage_id, b.start_time, b.end_time, b.hourly_rate, b.billable_hours,
         b.total_price, b.currency, b.status, b.payment_status, b.payment_deadline, b.created_at,
         g.owner_id, g.name as garage_name, g.address as garage_address, g.area as garage_area,
         g.district as garage_district, g.latitude, g.longitude, g.image_path,
         p.full_name as customer_name, v.registration_number as vehicle_number, v.vehicle_type,
         b.paid_payment_id
  from booking.bookings b
  join booking.v_garage g on g.id = b.garage_id
  join account.profiles p on p.id = b.user_id
  left join account.vehicles v on v.id = b.vehicle_id;
