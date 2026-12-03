import { Router } from 'express'
import { config } from '../config.js'
import type { AuthedRequest } from '../middleware/auth.js'
import { requireAuth } from '../middleware/auth.js'
import { login, registerEmployee } from '../services/authService.js'

export const authRouter = Router()

authRouter.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body as { email?: string; password?: string }
    const result = await login(email ?? '', password ?? '')
    res.status(result.ok ? 200 : 400).json(result)
  } catch (err) {
    next(err)
  }
})

authRouter.post('/register', async (req, res) => {
  if (!config.allowRegistration) {
    res.status(403).json({
      ok: false,
      message: 'El registro público está deshabilitado. Contacta al administrador.',
    })
    return
  }
  const { fullName, email, password, confirmPassword } = req.body as {
    fullName?: string
    email?: string
    password?: string
    confirmPassword?: string
  }
  const result = await registerEmployee(
    fullName ?? '',
    email ?? '',
    password ?? '',
    confirmPassword ?? '',
  )
  res.status(result.ok ? 201 : 400).json(result)
})

authRouter.get('/me', requireAuth, (req: AuthedRequest, res) => {
  res.json({ ok: true, user: req.user })
})
