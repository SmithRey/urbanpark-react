# Seguridad — Urban Park

## Antes de publicar en GitHub / Vercel

- [ ] `git status` **no** muestra `.env` ni `server/.env`.
- [ ] **Rotar** `SUPABASE_SERVICE_ROLE_KEY` si se compartió en capturas o chats.
- [ ] En Vercel: `JWT_SECRET` aleatorio (≥ 32 caracteres), no texto `urbanpark-dev` ni ejemplos del README.
- [ ] `CORS_ORIGIN` = URL exacta del frontend en producción.
- [ ] `ALLOW_REGISTRATION=false` y `SEED_DEMO=false` en producción (por defecto si `NODE_ENV=production`).
- [ ] Crear el primer administrador en Supabase/SQL con contraseña fuerte (no usar cuentas demo en prod).

## Controles en la API

| Tema | Comportamiento |
| --- | --- |
| Contraseñas | bcrypt (10); mínimo 8 caracteres al registrarse |
| JWT | 12 h; validación en cada request protegido |
| Registro | Deshabilitado en producción salvo `ALLOW_REGISTRATION=true` |
| Seed demo | Deshabilitado en producción salvo `SEED_DEMO=true` |
| CORS | Obligatorio `CORS_ORIGIN` en producción |
| Cuerpo JSON | Límite 64 KB |
| Supabase | RLS cerrado a `anon`; solo `service_role` en servidor |

## Riesgos conocientes (aceptables o pendientes)

- Sin rate limiting en `/login` (considerar Vercel Firewall o proxy).
- `/api/public/tariffs` es público (solo lectura de precios).
- Cuentas demo documentadas en README solo para desarrollo.