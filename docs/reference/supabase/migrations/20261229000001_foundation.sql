create extension if not exists postgis with schema extensions;

-- One schema per service. None of them is exposed through the Supabase Data API.
create schema account;
create schema garage;
create schema booking;
create schema payment;
create schema notify;

-- One login role per service. Set the passwords outside Git (see step 2.4).
create role svc_account login;
create role svc_garage  login;
create role svc_booking login;
create role svc_payment login;
create role svc_notify  login;

grant usage on schema account to svc_account;
grant usage on schema garage  to svc_garage;
grant usage on schema booking to svc_booking;
grant usage on schema payment to svc_payment;
grant usage on schema notify  to svc_notify;
grant usage on schema extensions to svc_garage;

create function account.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
