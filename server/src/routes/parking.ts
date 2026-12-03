import { Router } from 'express'
import { Roles } from '../domain.js'
import type { AuthedRequest } from '../middleware/auth.js'
import { requireAuth } from '../middleware/auth.js'
import { colombiaNow } from '../parkingBilling.js'
import {
  getActive,
  getHistory,
  getStats,
  getTariffs,
  registerEntry,
  registerExit,
  updateTariff,
} from '../services/parkingService.js'

export const parkingRouter = Router()

parkingRouter.use(requireAuth)

parkingRouter.get('/dashboard', async (_req, res) => {
  const [tariffs, active, history, stats] = await Promise.all([
    getTariffs(),
    getActive(),
    getHistory(50),
    getStats(),
  ])
  res.json({
    ok: true,
    now: colombiaNow().toISOString(),
    tariffs,
    active,
    history,
    stats,
  })
})

parkingRouter.post('/entry', async (req, res) => {
  const { plate, type } = req.body as { plate?: string; type?: string }
  const result = await registerEntry(plate ?? '', type ?? '')
  res.status(result.ok ? 200 : 400).json(result)
})

parkingRouter.post('/exit', async (req, res) => {
  const { plate } = req.body as { plate?: string }
  const result = await registerExit(plate ?? '')
  res.status(result.ok ? 200 : 400).json(result)
})

parkingRouter.patch('/tariffs/:type', async (req: AuthedRequest, res) => {
  if (req.user?.role !== Roles.Admin) {
    res.status(403).json({ ok: false, message: 'Solo el administrador puede cambiar las tarifas.' })
    return
  }
  const { rate } = req.body as { rate?: number }
  const vehicleType = Array.isArray(req.params.type) ? req.params.type[0] : req.params.type
  const result = await updateTariff(vehicleType ?? '', Number(rate))
  res.status(result.ok ? 200 : 400).json(result)
})
