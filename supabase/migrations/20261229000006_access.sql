-- What another service may see is spelled out as a view, never as a table grant.
create view booking.v_garage_terms as
  select id, price_per_hour, vehicle_type from garage.garages where is_active and not is_suspended;
create view payment.v_payable_booking as
  select id, user_id, total_price, currency, payment_deadline
  from booking.bookings where status = 'pending_payment' and payment_deadline > now();

-- Lock down every table, then open each one to its own service only.
do $$
declare t record;
begin
  for t in select schemaname s, tablename n from pg_tables
           where schemaname in ('garage','booking','payment','notify') loop
    execute format('alter table %I.%I enable row level security', t.s, t.n);
    execute format('create policy svc on %I.%I for all to %I using (true) with check (true)',
                   t.s, t.n, 'svc_' || t.s);
  end loop;
end $$;

grant select, insert, update, delete on all tables in schema garage to svc_garage;
revoke update on garage.garages from svc_garage;
grant update (name, address, division, district, area, landmark, postal_code, latitude, longitude,
              price_per_hour, total_spaces, vehicle_type, open_time, close_time, description, is_active)
  on garage.garages to svc_garage;              -- not owner_id, avg_rating, review_count, is_suspended
grant select, insert, update on all tables in schema booking to svc_booking;
grant select, insert, update on all tables in schema payment to svc_payment;
grant select, insert, update, delete on all tables in schema notify to svc_notify;

revoke execute on all functions in schema booking, garage from public;
grant execute on function booking.peak_usage to svc_booking, svc_garage;
grant usage on schema booking to svc_garage;

-- Realtime: a user hears their own topic; any signed-in user may hear a garage topic.
create policy "receive own and garage topics" on realtime.messages
  for select to authenticated using (
    realtime.messages.extension = 'broadcast' and (
      (select realtime.topic()) = 'user:' || (select auth.uid())::text
      or (select realtime.topic()) like 'garage:%'));

-- Storage: public read, and an owner can only write inside a folder named after their user id.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('garage-images', 'garage-images', true, 5242880, array['image/jpeg','image/png','image/webp']);
create policy "upload to own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'garage-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "delete from own folder" on storage.objects for delete to authenticated
  using (bucket_id = 'garage-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
