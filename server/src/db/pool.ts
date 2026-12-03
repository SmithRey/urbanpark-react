import type { ConnectionPool } from 'mssql'
import { config } from '../config.js'

let pool: ConnectionPool | null = null

export async function getPool(): Promise<ConnectionPool> {
  if (config.isProduction && process.env.VERCEL) {
    throw new Error('SQL Server no está disponible en Vercel. Usa DB_BACKEND=supabase.')
  }
  if (!pool) {
    const driver =
      process.platform === 'win32'
        ? (await import('mssql/msnodesqlv8.js')).default
        : (await import('mssql')).default
    pool = (await driver.connect(config.sql)) as ConnectionPool
  }
  return pool
}

export async function closePool(): Promise<void> {
  if (pool) {
    await pool.close()
    pool = null
  }
}