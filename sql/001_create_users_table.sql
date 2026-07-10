-- Run this in the Supabase SQL editor (or via CLI migration) before starting the server.

create extension if not exists "pgcrypto";

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_users_username on users (lower(username));

-- The backend talks to Supabase using the service_role key, which bypasses
-- Row Level Security entirely. RLS is enabled here as a safety net in case
-- this table is ever queried with a non-service-role key (e.g. anon key).
alter table users enable row level security;
