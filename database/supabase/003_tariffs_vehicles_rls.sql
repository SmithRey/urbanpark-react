-- Ejecutar solo si ya creaste public.users pero faltan tarifas/vehículos/RLS

CREATE TABLE IF NOT EXISTS public.tariffs (
  vehicle_type TEXT PRIMARY KEY,
  rate_per_hour NUMERIC(18, 2) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.vehicles (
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

CREATE INDEX IF NOT EXISTS ix_vehicles_plate_status ON public.vehicles (plate, status);

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tariffs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "deny anon users" ON public.users;
DROP POLICY IF EXISTS "deny anon tariffs" ON public.tariffs;
DROP POLICY IF EXISTS "deny anon vehicles" ON public.vehicles;

CREATE POLICY "deny anon users" ON public.users FOR ALL TO anon USING (false);
CREATE POLICY "deny anon tariffs" ON public.tariffs FOR ALL TO anon USING (false);
CREATE POLICY "deny anon vehicles" ON public.vehicles FOR ALL TO anon USING (false);