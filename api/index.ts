import serverless from 'serverless-http'
import { createApp } from '../server/dist/app.js'
import { prepareApi } from '../server/dist/bootstrap.js'

let handler: ReturnType<typeof serverless> | null = null
let ready = false
let preparing: Promise<void> | null = null

async function ensureReady(): Promise<void> {
  if (ready) return
  if (!preparing) {
    preparing = prepareApi().then(() => {
      handler = serverless(createApp())
      ready = true
    })
  }
  await preparing
}

export default async function vercelHandler(req: unknown, res: unknown) {
  try {
    await ensureReady()
    return handler!(req, res)
  } catch (err) {
    console.error('API init failed:', err)
    const r = res as { statusCode?: number; setHeader: (k: string, v: string) => void; end: (b: string) => void }
    r.statusCode = 500
    r.setHeader('Content-Type', 'application/json')
    r.end(
      JSON.stringify({
        ok: false,
        message: err instanceof Error ? err.message : 'Error al iniciar la API en Vercel.',
      }),
    )
  }
}