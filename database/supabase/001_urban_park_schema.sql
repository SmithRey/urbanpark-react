-- Urban Park — esquema para Supabase (PostgreSQL)
-- Ejecutar en: Supabase Dashboard → SQL Editor

create table if not exists public.users (
  id bigint generated always as identity primary key,
  full_name text not null,
  email text not null,
  password_hash text not null,
  role text not null,
  created_at timestamptz not null default now(),
  constraint users_email_unique unique (email)
);

create table if not exists public.tariffs (
  vehicle_type text primary key,
  rate_per_hour numeric(18, 2) not null
);

create table if not exists public.vehicles (
  id bigint generated always as identity primary key,
  plate text not null,
  vehicle_type text not null,
  entry_time timestamptz not null,
  exit_time timestamptz,
  rate_per_hour numeric(18, 2) not null,
  hours_charged int not null default 0,
  total_paid numeric(18, 2) not null default 0,
  status text not null
);

create index if not exists ix_vehicles_plate_status on public.vehicles (plate, status);

alter table public.users enable row level security;
alter table public.tariffs enable row level security;
alter table public.vehicles enable row level security;

-- La API usa la service role (solo en servidor). El cliente anónimo no accede a datos.
create policy "deny anon users" on public.users for all to anon using (false);
create policy "deny anon tariffs" on public.tariffs for all to anon using (false);
create policy "deny anon vehicles" on public.vehicles for all to anon using (false);