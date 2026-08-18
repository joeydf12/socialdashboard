-- Run this once in the Supabase SQL editor (Project → SQL Editor → New query).

create schema if not exists socialmedia;

create table if not exists socialmedia.follower_snapshots (
  id bigint generated always as identity primary key,
  platform text not null check (platform in ('instagram', 'facebook')),
  followers integer not null,
  captured_at date not null default current_date,
  created_at timestamptz not null default now(),
  unique (platform, captured_at)
);

-- Locked down: only the service_role key (used server-side by
-- /api/cron/snapshot and /api/growth-data) can read or write this table.
-- The browser never talks to this table directly.
alter table socialmedia.follower_snapshots enable row level security;

-- IMPORTANT: Supabase's REST API only exposes the "public" schema by
-- default. For the app to reach this table at all, add "socialmedia" under
-- Project Settings -> API -> Data API -> Exposed schemas, then save.

-- IMPORTANT: unlike "public", a custom schema has no grants for Supabase's
-- roles by default -- service_role can see the schema but gets a
-- "permission denied" until you grant it access explicitly:
grant usage on schema socialmedia to service_role;
grant all on all tables in schema socialmedia to service_role;
alter default privileges in schema socialmedia grant all on tables to service_role;
