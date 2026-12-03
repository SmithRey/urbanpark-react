-- Ejecutar en Supabase SQL Editor si la API dice "permission denied for table ..."
-- (tablas creadas a mano a veces no heredan permisos para service_role)

GRANT USAGE ON SCHEMA public TO postgres, anon, authenticated, service_role;

GRANT ALL ON TABLE public.users TO postgres, service_role;
GRANT ALL ON TABLE public.tariffs TO postgres, service_role;
GRANT ALL ON TABLE public.vehicles TO postgres, service_role;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO postgres, service_role;