-- Local development only. `npx supabase db reset` runs this; `db push` does not.
alter role svc_account password 'local';
alter role svc_garage  password 'local';
alter role svc_booking password 'local';
alter role svc_payment password 'local';
alter role svc_notify  password 'local';
