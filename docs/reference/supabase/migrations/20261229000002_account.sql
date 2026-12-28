create table account.profiles (
  id          uuid primary key references auth.users(id) on delete restrict,
  full_name   text not null check (length(full_name) between 1 and 120),
  phone       text,
  role        text not null default 'user' check (role in ('user','owner','admin')),
  avatar_url  text,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger profiles_touch before update on account.profiles
  for each row execute function account.touch_updated_at();

create table account.vehicles (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references account.profiles(id),
  vehicle_type        text not null check (vehicle_type in ('car','suv','motorcycle','other')),
  brand               text,
  model               text,
  registration_number text not null,
  color               text,
  created_at          timestamptz not null default now(),
  unique (user_id, registration_number)
);

-- Create the profile when Supabase Auth creates the user.
-- Sign-up metadata is written by the client, so only 'owner' is honoured;
-- everything else, including 'admin', becomes 'user'.
create function account.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into account.profiles (id, full_name, phone, role)
  values (
    new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), 'New user'), 120),
    nullif(new.raw_user_meta_data->>'phone', ''),
    case when new.raw_user_meta_data->>'role' = 'owner' then 'owner' else 'user' end
  );
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function account.handle_new_user();

-- Custom access token hook: puts the role in every JWT so Go can read it.
create function account.access_token_hook(event jsonb) returns jsonb
language plpgsql stable set search_path = '' as $$
declare r text;
begin
  select case when is_active then role else 'suspended' end into r
  from account.profiles where id = (event->>'user_id')::uuid;
  return jsonb_set(event, '{claims,user_role}', to_jsonb(coalesce(r, 'user')));
end $$;
revoke execute on function account.access_token_hook from public, anon, authenticated;
grant usage   on schema account to supabase_auth_admin;
grant execute on function account.access_token_hook to supabase_auth_admin;
grant select  on account.profiles to supabase_auth_admin;

alter table account.profiles enable row level security;
alter table account.vehicles enable row level security;
create policy auth_hook on account.profiles for select to supabase_auth_admin using (true);
create policy svc on account.profiles for all to svc_account using (true) with check (true);
create policy svc on account.vehicles for all to svc_account using (true) with check (true);

-- The service cannot change role or is_active through the normal update path.
grant select on account.profiles to svc_account;
grant update (full_name, phone, avatar_url) on account.profiles to svc_account;
grant select, insert, update, delete on account.vehicles to svc_account;
