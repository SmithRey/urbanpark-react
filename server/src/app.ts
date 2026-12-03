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

  function sendHealth(res: express.Response): void {
    res.json(
      config.isProduction
        ? { ok: true, service: 'urbanpark-api' }
        : { ok: true, service: 'urbanpark-api', db: config.dbBackend },
    )
  }

  function isHealthRequest(req: express.Request): boolean {
    const pathOnly = (req.originalUrl || req.url || req.path || '').split('?')[0]
    return (
      pathOnly === '/api/health' ||
      pathOnly === '/health' ||
      pathOnly.endsWith('/health') ||
      req.path === '/api/health' ||
      req.path === '/health'
    )
  }

  app.use((req, res, next) => {
    if (isHealthRequest(req)) {
      sendHealth(res)
      return
    }
    next()
  })

  app.get('/api/health', (_req, res) => {
    sendHealth(res)
  })

  app.use(async (req, res, next) => {
    if (isHealthRequest(req)) {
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