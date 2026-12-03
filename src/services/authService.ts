import { api, setToken } from '../api/client'
import { Roles, type Role, type SessionUser } from '../domain/types'

export type AuthResult = {
  ok: boolean
  message: string
  user?: SessionUser
}

export function canEditTariffs(role: Role | null | undefined): boolean {
  return role === Roles.Admin
}

export async function fetchMe(): Promise<SessionUser | null> {
  try {
    const data = await api<{ ok: boolean; user: SessionUser }>('/api/auth/me')
    return data.user
  } catch {
    setToken(null)
    return null
  }
}

export async function login(email: string, password: string): Promise<AuthResult> {
  const data = await api<AuthResult & { token?: string }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
  if (data.ok && data.token) setToken(data.token)
  return data
}

export function logout(): void {
  setToken(null)
}

export async function registerEmployee(
  fullName: string,
  email: string,
  password: string,
  confirmPassword: string,
): Promise<AuthResult> {
  return api<AuthResult>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ fullName, email, password, confirmPassword }),
  })
}
