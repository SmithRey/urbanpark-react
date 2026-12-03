# Urban Park (React)

Aplicación de parqueadero **Urban Park**: proyecto independiente con frontend React, API Node y base **UrbanParkDb** en SQL Server.

## Arquitectura

| Capa | Tecnología |
| --- | --- |
| Frontend | React + Vite + TypeScript |
| API | Node + Express (`server/`) |
| Base de datos (local) | SQL Server · **`UrbanParkDb`** |
| Base de datos (nube) | **Supabase** (PostgreSQL) — ver `database/supabase/` |

## 1. Crear la base de datos (una vez)

Los scripts en `database/` (SQL Server y `database/supabase/`) son **solo esquema**; no incluyen datos de producción.

En **SSMS**, ejecuta:

`database/CreateUrbanParkDb.sql`

## 2. Variables de entorno

```powershell
copy .env.example .env          # raíz: VITE_SUPABASE_* (cliente)
cd server
copy .env.example .env          # API: JWT, SQL Server o Supabase
npm install
```

| Entorno | `DB_BACKEND` | Qué configurar |
| --- | --- | --- |
| Local (Windows) | `mssql` (por defecto) | `DB_SERVER`, `DB_NAME` |
| Vercel / nube | `supabase` | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `JWT_SECRET` |

Por defecto en local la API usa **`SmItHy777`** y **`UrbanParkDb`**. Con `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` (o `DB_BACKEND=supabase`) la API usa Supabase en lugar de SQL Server.

## 3. Ejecutar

Desde la raíz del proyecto (`UrbanPark-React`):

```powershell
npm install
npm run dev:all
```

- Web: http://localhost:5173  
- API: http://localhost:3001  

## Cuentas demo

| Correo | Contraseña | Rol |
| --- | --- | --- |
| `admin@urbanpark.com` | `Admin123!` | Administrador |
| `caja@urbanpark.com` | `Empleado123!` | Empleado |

Solo para **desarrollo** o pruebas controladas. La API las crea con `seed.ts` **únicamente** si `SEED_DEMO=true` y la tabla `users` está vacía.

En **producción (Vercel)** conviene `SEED_DEMO=false` y `ALLOW_REGISTRATION=false` (el script `deploy-vercel.ps1` los deja así). Con `SEED_DEMO=false` **no** se crean usuarios demo en cada arranque ni en cada deploy.

Las cuentas de prueba usadas en demos o capturas pueden seguir existiendo en Supabase si se generaron durante la **configuración inicial** (sembrado manual, SQL o un deploy temporal con `SEED_DEMO=true`). Eso no contradice tener `SEED_DEMO=false` en Production: solo evita **nuevos** seeds automáticos.

## Scripts

| Comando | Descripción |
| --- | --- |
| `npm run dev:all` | Frontend + API |
| `npm run dev` | Solo frontend |
| `npm run dev:server` | Solo API |
| `npm run build` | Build del cliente |

## Nota sobre renombre

Si antes usabas `ParkSmartReactDb`, crea **`UrbanParkDb`** con el script nuevo (o renombra la base en SSMS) y actualiza `DB_NAME` en `.env`.

## Seguridad

| Aspecto | Implementación |
| --- | --- |
| Contraseñas | `bcryptjs` (cost 10); solo hash en SQL Server o `password_hash` en Supabase |
| Sesiones | JWT (Bearer), expiración 12 h; token en `sessionStorage` del navegador |
| API protegida | Rutas `/api/parking/*` y `GET /api/auth/me` exigen JWT válido |
| Tarifas | Solo rol **Administrador** puede `PATCH /api/parking/tariffs/:type` |
| Secretos | `server/.env` está en `.gitignore`; usar `server/.env.example` como plantilla |
| Producción | Con `NODE_ENV=production`, la API no arranca si `JWT_SECRET` sigue siendo el valor de ejemplo |

**No subas a GitHub** archivos `.env` con secretos reales. Opcional: define `CORS_ORIGIN` en producción (orígenes separados por coma).

## Publicar en GitHub

```powershell
git init          # si aún no hay repo
git add .
git status        # confirma que NO aparecen .env ni node_modules
git commit -m "feat: Urban Park React + API"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/urbanpark-react.git
git push -u origin main
```

## Supabase

1. Crea un proyecto en [Supabase](https://supabase.com).
2. En **SQL Editor**, ejecuta `database/supabase/001_urban_park_schema.sql`.
3. En **Project Settings → API**, copia URL y claves a `.env` y `server/.env` (service role solo en servidor).

El cliente React incluye `@supabase/supabase-js` (`src/lib/supabase.ts`) con las variables `VITE_SUPABASE_*`. La lógica del parqueadero sigue pasando por la API (JWT + bcrypt); Supabase es la base de datos en la nube.

## Desplegar en Vercel

1. Sube el repo a GitHub.
2. En Vercel → **Import**, framework **Vite**, raíz del repo.
3. Variables de entorno del proyecto (Production):

| Variable | Dónde |
| --- | --- |
| `VITE_SUPABASE_URL` | Frontend |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Frontend |
| `JWT_SECRET` | API (serverless) |
| `DB_BACKEND` | `supabase` |
| `SUPABASE_URL` | API |
| `SUPABASE_SERVICE_ROLE_KEY` | API (secreto) |
| `CORS_ORIGIN` | URL de tu app en Vercel |
| `ALLOW_REGISTRATION` | `false` en producción |
| `SEED_DEMO` | `false` en producción |

4. `vercel.json` enruta `/api/*` a `api/index.ts` (Express exportado directamente para Vercel) y el resto al SPA.

No definas `NODE_ENV` manualmente en Vercel (puede romper la instalación de dependencias de build).

En local, `npm run dev:all` sigue usando SQL Server; Vercel usa Supabase automáticamente con las variables anteriores.

### Despliegue rápido (CLI)

```powershell
cd C:\Users\smith\Desktop\UrbanPark-React
npx vercel login
powershell -ExecutionPolicy Bypass -File .\scripts\deploy-vercel.ps1
```

El script lee `.env` y `server\.env` (sin subirlos a Git), configura variables en Vercel y hace `deploy --prod`.
