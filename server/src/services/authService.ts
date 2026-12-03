import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { config } from '../config.js'
import { getDataAccess } from '../data/index.js'
import { Roles, type Role, type SessionUser } from '../domain.js'
import { colombiaNow } from '../parkingBilling.js'

export type AuthResult = {
  ok: boolean
  message: string
  user?: SessionUser
  token?: string
}

function normalizeEmail(email: string | null | undefined): string | null {
  if (!email?.trim()) return null
  const value = email.trim().toLowerCase()
  return value.includes('@') && value.length <= 256 ? value : null
}

function mapSessionUser(row: {
  id: number
  fullName: string
  email: string
  role: Role
}): SessionUser {
  return {
    id: row.id,
    fullName: row.fullName,
    email: row.email,
    role: row.role,
  }
}

export function signToken(user: SessionUser): string {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role, name: user.fullName },
    config.jwtSecret,
    { expiresIn: '12h' },
  )
}

export async function login(emailRaw: string, password: string): Promise<AuthResult> {
  const email = normalizeEmail(emailRaw)
  if (!email || !password) {
    return { ok: false, message: 'Correo y contraseña son obligatorios.' }
  }

  const db = await getDataAccess()
  const row = await db.findUserByEmail(email)
  if (!row) {
    return { ok: false, message: 'Correo o contraseña incorrectos.' }
  }

  const ok = await bcrypt.compare(password, row.passwordHash)
  if (!ok) return { ok: false, message: 'Correo o contraseña incorrectos.' }

  const user = mapSessionUser(row)
  return {
    ok: true,
    message: `Bienvenido, ${user.fullName}.`,
    user,
    token: signToken(user),
  }
}

export async function registerEmployee(
  fullName: string,
  emailRaw: string,
  password: string,
  confirmPassword: string,
): Promise<AuthResult> {
  const name = fullName.trim()
  const email = normalizeEmail(emailRaw)

  if (name.length < 3) {
    return { ok: false, message: 'Escribe tu nombre completo (mínimo 3 caracteres).' }
  }
  if (!email) return { ok: false, message: 'Correo electrónico no válido.' }
  if (password.length < 8) {
    return { ok: false, message: 'La contraseña debe tener al menos 8 caracteres.' }
  }
  if (password !== confirmPassword) {
    return { ok: false, message: 'Las contraseñas no coinciden.' }
  }

  const db = await getDataAccess()
  const exists = await db.findUserByEmail(email)
  if (exists) {
    return {
      ok: false,
      message: 'Ya existe una cuenta con ese correo. Inicia sesión o usa otro correo.',
    }
  }

  const hash = await bcrypt.hash(password, 10)
  const inserted = await db.insertUser({
    fullName: name,
    email,
    passwordHash: hash,
    role: Roles.Employee,
    createdAt: colombiaNow(),
  })

  const user = mapSessionUser(inserted)
  return {
    ok: true,
    message: 'Cuenta creada como Empleado. Ya puedes iniciar sesión.',
    user,
  }
}

export async function findUserById(id: number): Promise<SessionUser | null> {
  const db = await getDataAccess()
  const row = await db.findUserById(id)
  if (!row) return null
  return mapSessionUser(row)
}