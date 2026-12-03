import { prepareApi } from './bootstrap.js'
import { createApp } from './app.js'
import { config } from './config.js'

async function main() {
  await prepareApi()
  const app = createApp()
  app.listen(config.port, () => {
    console.log(`Urban Park API en http://localhost:${config.port} (db: ${config.dbBackend})`)
  })
}

main().catch((err: unknown) => {
  const message =
    err instanceof Error
      ? err.message
      : typeof err === 'object' && err !== null && 'message' in err
        ? String((err as { message: unknown }).message)
        : String(err)
  console.error('No se pudo iniciar la API:', message)
  console.error(
    config.dbBackend === 'supabase'
      ? 'Revisa SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY y el esquema en Supabase.'
      : 'Revisa SQL Server (SmItHy777), UrbanParkDb y server/.env.',
  )
  process.exit(1)
})