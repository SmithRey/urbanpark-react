# Seguridad — Urban Park

## Antes de publicar en GitHub / Vercel

- [ ] `git status` **no** muestra `.env` ni `server/.env`.
- [ ] **Rotar** `SUPABASE_SERVICE_ROLE_KEY` si se compartió en capturas o chats.
- [ ] En Vercel: `JWT_SECRET` aleatorio (≥ 32 caracteres), no texto `urbanpark-dev` ni ejemplos del README.
- [ ] `CORS_ORIGIN` = URL exacta del frontend en producción.
- [ ] `ALLOW_REGISTRATION=false` y `SEED_DEMO=false` en Vercel Production (el script `deploy-vercel.ps1` los fija en `false`).
- [ ] Si en Supabase aún existen `admin@urbanpark.com` / `caja@urbanpark.com` por un seed anterior, cambia contraseñas o bórralas y crea administradores con credenciales fuertes.

## Controles en la API

| Tema | Comportamiento |
| --- | --- |
| Contraseñas | bcrypt (10); mínimo 8 caracteres al registrarse |
| JWT | 12 h; validación en cada request protegido |
| Registro | Deshabilitado en producción salvo `ALLOW_REGISTRATION=true` |
| Seed demo | Con `SEED_DEMO=false` no se insertan usuarios/vehículos demo; filas ya creadas en BD no se borran solas |
| CORS | Obligatorio `CORS_ORIGIN` en producción |
| Cuerpo JSON | Límite 64 KB |
| Supabase | RLS cerrado a `anon`; solo `service_role` en servidor |

## Riesgos conocientes (aceptables o pendientes)

- Sin rate limiting en `/login` (considerar Vercel Firewall o proxy).
- `/api/public/tariffs` es público (solo lectura de precios).
- Cuentas demo en README: solo desarrollo. En informes de despliegue, aclarar si las capturas usaron cuentas creadas en la configuración inicial (`SEED_DEMO` temporal).