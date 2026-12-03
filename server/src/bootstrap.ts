import { assertProductionConfig } from './config.js'
import { getDataAccess } from './data/index.js'
import { ensureSchemaAndSeed } from './db/seed.js'

export async function prepareApi(): Promise<void> {
  assertProductionConfig()
  await getDataAccess()
  await ensureSchemaAndSeed()
}