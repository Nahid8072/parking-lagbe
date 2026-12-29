create table garage.garages (
  id             uuid primary key default gen_random_uuid(),
  owner_id       uuid not null references account.profiles(id),
  name           text not null check (length(name) between 2 and 120),
  address        text not null,
  division       text,
  district       text not null,
  area           text not null,
  landmark       text,
  postal_code    text,
  latitude       double precision not null check (latitude  between -90 and 90),
  longitude      double precision not null check (longitude between -180 and 180),
  geog           extensions.geography(point, 4326) generated always as
                 (extensions.st_setsrid(extensions.st_makepoint(longitude, latitude), 4326)::extensions.geography) stored,
  price_per_hour numeric(10,2) not null check (price_per_hour > 0),
  total_spaces   integer not null check (total_spaces >= 1),
  vehicle_type   text not null check (vehicle_type in ('car','suv','motorcycle','other')),
  open_time      time not null,
  close_time     time not null,             -- '24:00' is valid and means midnight
  description    text check (length(description) <= 1000),
  is_active      boolean not null default true,   -- owner's open/closed switch
  is_suspended   boolean not null default false,  -- admin's switch
  avg_rating     numeric(3,2) not null default 0,
  review_count   integer not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  check (close_time > open_time)            -- no overnight schedules in the MVP
);
create index garages_geog_idx  on garage.garages using gist (geog) where is_active and not is_suspended;
create index garages_owner_idx on garage.garages (owner_id);
create trigger garages_touch before update on garage.garages
  for each row execute function account.touch_updated_at();

create table garage.amenities (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  icon text,
  is_active boolean not null default true
);
insert into garage.amenities (name) values
  ('CCTV'),('Covered parking'),('Security guard'),('Gated entrance'),('Lighting'),
  ('Wide entrance'),('EV charging'),('Car wash'),('Disabled access'),('Indoor parking');

create table garage.garage_amenities (
  garage_id  uuid references garage.garages(id) on delete cascade,
  amenity_id uuid references garage.amenities(id),
  primary key (garage_id, amenity_id)
);

create table garage.garage_images (
  id           uuid primary key default gen_random_uuid(),
  garage_id    uuid not null references garage.garages(id) on delete cascade,
  storage_path text not null,
  is_primary   boolean not null default false,
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now()
);
create unique index one_primary_image on garage.garage_images (garage_id) where is_primary;
