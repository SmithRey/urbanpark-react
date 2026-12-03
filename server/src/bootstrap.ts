import { getDataAccess } from './data/index.js'
import { ensureSchemaAndSeed } from './db/seed.js'

export async function prepareApi(): Promise<void> {
  await getDataAccess()
  await ensureSchemaAndSeed()
}