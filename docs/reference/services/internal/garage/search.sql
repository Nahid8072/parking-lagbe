-- $1 lng, $2 lat, $3 radius in metres, $4 from, $5 to, $6 vehicle type
select g.id::text, g.name, g.area, g.latitude, g.longitude, g.price_per_hour::text,
       g.avg_rating::float8, g.review_count, g.open_time::text, g.close_time::text,
       extensions.st_distance(g.geog, p.geog) as distance_m,
       g.total_spaces - booking.peak_usage(g.id, $4::timestamptz, $5::timestamptz) as spaces_left
from garage.garages g,
     (select extensions.st_setsrid(extensions.st_makepoint($1::float8, $2::float8), 4326)::extensions.geography as geog) p
where g.is_active and not g.is_suspended
  and g.vehicle_type = $6::text
  and extensions.st_dwithin(g.geog, p.geog, $3::float8)
  and $4::timestamptz at time zone 'Asia/Dhaka' >= ($4::timestamptz at time zone 'Asia/Dhaka')::date + g.open_time
  and $5::timestamptz at time zone 'Asia/Dhaka' <= ($4::timestamptz at time zone 'Asia/Dhaka')::date + g.close_time
order by distance_m
limit 100
