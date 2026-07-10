-- Run this in the Supabase SQL editor (or via CLI migration) after 001_create_users_table.sql.
-- Adds the Sales Tracking feature: Revenue, COGS, and Utilities, all scoped per user.

create table if not exists revenue (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  date date not null,
  total_sales numeric(12, 2) not null check (total_sales > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, date)
);

create index if not exists idx_revenue_user_date on revenue (user_id, date);

create table if not exists cogs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  date date not null,
  product_item text not null,
  unit_of_measure text not null,
  cost numeric(12, 2) not null check (cost > 0),
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_cogs_user_date on cogs (user_id, date);

create table if not exists utilities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  utility_name text not null,
  -- Always stored as the first day of the month, e.g. 2026-07-01, so each
  -- utility can carry a distinct cost per billing month (history is kept).
  billing_month date not null,
  monthly_cost numeric(12, 2) not null check (monthly_cost > 0),
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, utility_name, billing_month)
);

create index if not exists idx_utilities_user_month on utilities (user_id, billing_month);

-- Same convention as 001: the backend always uses the service_role key, which
-- bypasses RLS. RLS is enabled as a safety net in case these tables are ever
-- queried with a non-service-role key.
alter table revenue enable row level security;
alter table cogs enable row level security;
alter table utilities enable row level security;
