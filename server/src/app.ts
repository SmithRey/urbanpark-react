import cors from 'cors'
import express from 'express'
import { config } from './config.js'
import { authRouter } from './routes/auth.js'
import { parkingRouter } from './routes/parking.js'
import { getTariffs } from './services/parkingService.js'

let apiReady: Promise<void> | null = null

async function ensureApiReady(): Promise<void> {
  if (!apiReady) {
    apiReady = import('./bootstrap.js').then((m) => m.prepareApi())
  }
  await apiReady
}

export function createApp(): express.Express {
  const app = express()

  app.use(
    cors(
      config.corsOrigin
        ? { origin: config.corsOrigin.split(',').map((o) => o.trim()), credentials: true }
        : { origin: true, credentials: true },
    ),
  )
  app.use(express.json({ limit: '64kb' }))

  app.get('/api/health', (_req, res) => {
    res.json(
      config.isProduction
        ? { ok: true, service: 'urbanpark-api' }
        : { ok: true, service: 'urbanpark-api', db: config.dbBackend },
    )
  })

  app.use(async (req, res, next) => {
    if (req.path === '/api/health') {
      next()
      return
    }
    try {
      await ensureApiReady()
      next()
    } catch (err) {
      next(err)
    }
  })

  app.get('/api/public/tariffs', async (_req, res) => {
    res.json({ tariffs: await getTariffs() })
  })

  app.use('/api/auth', authRouter)
  app.use('/api/parking', parkingRouter)

  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(err)
    const hint =
      config.dbBackend === 'supabase'
        ? 'Verifica las variables de Supabase y que ejecutaste database/supabase/001_urban_park_schema.sql.'
        : 'Verifica SQL Server, UrbanParkDb y server/.env (DB_SERVER, DB_NAME).'
    res.status(500).json({ ok: false, message: `Error del servidor. ${hint}` })
  })

  return app
}