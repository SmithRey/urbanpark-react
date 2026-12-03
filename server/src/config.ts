import 'dotenv/config'
import type { config as MssqlConfig } from 'mssql'

function odbcConnectionString(server: string, database: string): string {
  const driver = process.env.DB_ODBC_DRIVER ?? 'ODBC Driver 17 for SQL Server'
  return `Driver={${driver}};Server=${server};Database=${database};Trusted_Connection=Yes;TrustServerCertificate=Yes;`
}

function buildSqlConfig(): MssqlConfig | string {
  if (process.env.DATABASE_URL) {
    return process.env.DATABASE_URL
  }

  const server = process.env.DB_SERVER ?? 'SmItHy777'
  const database = process.env.DB_NAME ?? 'UrbanParkDb'

  if (process.platform === 'win32') {
    // En SmItHy777 sqlcmd usa canal compartido; tedious (TCP) falla si 1433 no está abierto.
    // ODBC 17 + cadena explícita funciona igual que el cliente .NET.
    return {
      driver: 'msnodesqlv8',
      connectionString: odbcConnectionString(server, database),
    } as unknown as MssqlConfig
  }

  return {
    server,
    database,
    options: {
      encrypt: false,
      trustServerCertificate: true,
    },
    authentication: { type: 'default', options: {} },
  } as unknown as MssqlConfig
}

const jwtSecret = process.env.JWT_SECRET ?? 'dev-only-change-me'

/** Vercel inyecta VERCEL_ENV; no usar NODE_ENV en variables de build (rompe npm install). */
function isProductionEnv(): boolean {
  const vercel = process.env.VERCEL_ENV?.trim()
  if (vercel === 'production' || vercel === 'preview') return true
  return process.env.NODE_ENV === 'production'
}

const isProduction = isProductionEnv()

const WEAK_JWT_MARKERS = ['dev-only-change-me', 'cambia-este-secreto', 'urbanpark-dev'] as const

function jwtLooksWeak(secret: string): boolean {
  if (secret.length < 32) return true
  const lower = secret.toLowerCase()
  return WEAK_JWT_MARKERS.some((m) => lower.includes(m))
}

const corsOrigin =
  process.env.CORS_ORIGIN?.trim() ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : undefined) ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined)

export function assertProductionConfig(): void {
  if (!isProduction) return
  if (jwtLooksWeak(jwtSecret)) {
    throw new Error(
      'En producción JWT_SECRET debe ser largo (≥32 caracteres) y no usar valores de ejemplo ni de desarrollo.',
    )
  }
  if (!corsOrigin) {
    throw new Error('En producción define CORS_ORIGIN o despliega en Vercel (VERCEL_URL).')
  }
  if (dbBackend === 'supabase') {
    if (!process.env.SUPABASE_URL?.trim() || !process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()) {
      throw new Error('Con DB_BACKEND=supabase necesitas SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY.')
    }
  }
  if (process.env.VERCEL && dbBackend === 'mssql') {
    throw new Error(
      'En Vercel no hay SQL Server local: define DB_BACKEND=supabase, SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY.',
    )
  }
}

function envFlag(name: string, defaultValue: boolean): boolean {
  const raw = process.env[name]?.trim().toLowerCase()
  if (raw === undefined || raw === '') return defaultValue
  return raw === '1' || raw === 'true' || raw === 'yes'
}

export type DbBackend = 'mssql' | 'supabase'

function resolveDbBackend(): DbBackend {
  const hasSupabase =
    Boolean(process.env.SUPABASE_URL?.trim()) && Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim())
  const explicit = process.env.DB_BACKEND?.trim().toLowerCase()
  if (explicit === 'supabase') {
    if (!hasSupabase) {
      console.warn('DB_BACKEND=supabase pero falta SUPABASE_SERVICE_ROLE_KEY; usando mssql.')
      return 'mssql'
    }
    return 'supabase'
  }
  if (explicit === 'mssql') return 'mssql'
  if (hasSupabase) return 'supabase'
  return 'mssql'
}

const dbBackend = resolveDbBackend()

export const config = {
  port: Number(process.env.PORT ?? 3001),
  jwtSecret,
  corsOrigin,
  isProduction,
  /** En producción por defecto false: evita crear empleados sin control. */
  allowRegistration: envFlag('ALLOW_REGISTRATION', !isProduction),
  /** En producción por defecto false: no crea admin@ / contraseñas públicas. */
  seedDemo: envFlag('SEED_DEMO', !isProduction),
  dbBackend,
  supabaseUrl: process.env.SUPABASE_URL?.trim() ?? '',
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? '',
  sql: buildSqlConfig(),
}
