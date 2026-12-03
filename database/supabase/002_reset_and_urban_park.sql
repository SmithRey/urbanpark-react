-- Urban Park: reemplaza el esquema personalizado (profiles/tariffs/vehicles)
-- por el que usa la API del proyecto.
-- Ejecutar UNA VEZ en Supabase → SQL Editor → Run

-- Primero tablas (CASCADE quita las políticas RLS; evita error si "users" no existe)
DROP TABLE IF EXISTS public.vehicles CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;
DROP TABLE IF EXISTS public.users CASCADE;
DROP TABLE IF EXISTS public.tariffs CASCADE;

-- Esquema compatible con server/src/data/supabaseData.ts
CREATE TABLE public.users (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT users_email_unique UNIQUE (email)
);

CREATE TABLE public.tariffs (
  vehicle_type TEXT PRIMARY KEY,
  rate_per_hour NUMERIC(18, 2) NOT NULL
);

CREATE TABLE public.vehicles (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  plate TEXT NOT NULL,
  vehicle_type TEXT NOT NULL,
  entry_time TIMESTAMPTZ NOT NULL,
  exit_time TIMESTAMPTZ,
  rate_per_hour NUMERIC(18, 2) NOT NULL,
  hours_charged INT NOT NULL DEFAULT 0,
  total_paid NUMERIC(18, 2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL
);

CREATE INDEX ix_vehicles_plate_status ON public.vehicles (plate, status);

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tariffs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "deny anon users" ON public.users FOR ALL TO anon USING (false);
CREATE POLICY "deny anon tariffs" ON public.tariffs FOR ALL TO anon USING (false);
CREATE POLICY "deny anon vehicles" ON public.vehicles FOR ALL TO anon USING (false);

GRANT USAGE ON SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL ON TABLE public.users TO postgres, service_role;
GRANT ALL ON TABLE public.tariffs TO postgres, service_role;
GRANT ALL ON TABLE public.vehicles TO postgres, service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO postgres, service_role;

-- Los datos demo (usuarios, tarifas, vehículos) los crea la API al arrancar (seed).