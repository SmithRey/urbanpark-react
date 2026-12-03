import type { NextFunction, Request, Response } from 'express'
import jwt, { type JwtPayload } from 'jsonwebtoken'
import { config } from '../config.js'
import type { SessionUser } from '../domain.js'
import { findUserById } from '../services/authService.js'

export type AuthedRequest = Request & { user?: SessionUser }

export async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization
  const token = header?.startsWith('Bearer ') ? header.slice(7) : null
  if (!token) {
    res.status(401).json({ ok: false, message: 'Sesión requerida.' })
    return
  }

  try {
    const payload = jwt.verify(token, config.jwtSecret)
    const sub =
      typeof payload === 'object' && payload !== null && 'sub' in payload
        ? Number((payload as JwtPayload).sub)
        : NaN
    if (!Number.isFinite(sub)) {
      res.status(401).json({ ok: false, message: 'Sesión inválida.' })
      return
    }
    const user = await findUserById(sub)
    if (!user) {
      res.status(401).json({ ok: false, message: 'Sesión inválida.' })
      return
    }
    req.user = user
    next()
  } catch {
    res.status(401).json({ ok: false, message: 'Sesión expirada o inválida.' })
  }
}
