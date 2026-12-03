import { config } from '../config.js'
import { getPool } from '../db/pool.js'
import { mssqlData } from './mssqlData.js'
import { supabaseData } from './supabaseData.js'
import type { DataAccess } from './types.js'

let dataAccess: DataAccess | null = null

export async function getDataAccess(): Promise<DataAccess> {
  if (dataAccess) return dataAccess

  if (config.dbBackend === 'supabase') {
    dataAccess = supabaseData
    return dataAccess
  }

  await getPool()
  dataAccess = mssqlData
  return dataAccess
}