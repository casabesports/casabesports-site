do $$ begin create role anon nologin; exception when others then null; end $$; do $$ begin create role authenticated nologin; exception when others then null; end $$;
create schema auth;
create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}', last_sign_in_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
grant usage on schema auth to authenticated, anon; grant execute on function auth.uid() to authenticated, anon;
grant usage on schema public to authenticated, anon;
create function public.est_admin() returns boolean language sql stable as $$ select coalesce(current_setting('request.admin', true), '') = '1' $$;
grant execute on function public.est_admin() to authenticated;
insert into auth.users (id, email) values
 ('00000000-0000-0000-0000-00000000000a','admin@x'),('00000000-0000-0000-0000-00000000000b','club@x'),
 ('00000000-0000-0000-0000-00000000000c','photo@x'),('00000000-0000-0000-0000-00000000000d','mineur@x'),('00000000-0000-0000-0000-00000000000e','scout@x');
