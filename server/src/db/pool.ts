import sql from 'mssql/msnodesqlv8.js'
import type { ConnectionPool } from 'mssql'
import { config } from '../config.js'

export { sql }

let pool: ConnectionPool | null = null

export async function getPool(): Promise<ConnectionPool> {
  if (!pool) {
    pool = (await sql.connect(config.sql)) as ConnectionPool
  }
  return pool
}

export async function closePool(): Promise<void> {
  if (pool) {
    await pool.close()
    pool = null
  }
}
