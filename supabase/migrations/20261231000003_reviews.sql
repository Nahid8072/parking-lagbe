-- Step 10: what garage-service may see of bookings and reviewers.

-- Enough to review a booking and nothing else. guard_review() checks the same again.
create view garage.v_booking as
  select id, user_id, garage_id, status = 'completed' and payment_status = 'paid' as can_be_reviewed
  from booking.bookings;

-- Everybody can read reviews, so of the reviewer there is only a first name. Many names here
-- begin with a title, such as "Md. Rahim Uddin". "Md." alone would say nothing.
create view garage.v_review as
  select r.id, r.garage_id, r.rating, r.comment, r.created_at,
         substring(btrim(p.full_name) from '(?i)^(?:(?:md|mohd|mst|mr|mrs|ms|dr)\.?\s+)?\S+') as first_name
  from garage.reviews r join account.profiles p on p.id = r.user_id;

grant select on garage.v_booking, garage.v_review to svc_garage;

-- Whether a booking was reviewed is not stored anywhere: the review exists or it does not.
create or replace view booking.v_booking as
  select b.id, b.user_id, b.garage_id, b.start_time, b.end_time, b.hourly_rate, b.billable_hours,
         b.total_price, b.currency, b.status, b.payment_status, b.payment_deadline, b.created_at,
         g.owner_id, g.name as garage_name, g.address as garage_address, g.area as garage_area,
         g.district as garage_district, g.latitude, g.longitude, g.image_path,
         p.full_name as customer_name, v.registration_number as vehicle_number, v.vehicle_type,
         b.paid_payment_id, r.rating as review_rating, r.comment as review_comment
  from booking.bookings b
  join booking.v_garage g on g.id = b.garage_id
  join account.profiles p on p.id = b.user_id
  left join account.vehicles v on v.id = b.vehicle_id
  left join garage.reviews r on r.booking_id = b.id;
