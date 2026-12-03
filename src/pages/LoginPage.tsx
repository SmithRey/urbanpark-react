import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { AlertBanner } from '../components/AlertBanner'
import { useUrbanPark } from '../context/UrbanParkContext'
import { Roles } from '../domain/types'

export function LoginPage() {
  const { user, login, alert, clearAlert } = useUrbanPark()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const rolHint = params.get('rol')

  const [email, setEmail] = useState(
    rolHint === 'admin' ? 'admin@urbanpark.com' : rolHint === 'empleado' ? 'caja@urbanpark.com' : '',
  )
  const [password, setPassword] = useState('')

  if (user) return <Navigate to="/panel" replace />

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const result = await login(email, password)
    if (result.ok) navigate('/panel')
  }

  const hint =
    rolHint === 'admin'
      ? `Inicio de sesión como ${Roles.Admin}`
      : rolHint === 'empleado'
        ? `Inicio de sesión como ${Roles.Employee}`
        : 'Iniciar sesión'

  return (
    <section className="auth-panel">
      <h1 className="section-title">{hint}</h1>
      {alert ? <AlertBanner kind={alert.kind} message={alert.message} onClose={clearAlert} /> : null}
      <form className="form-stack" onSubmit={onSubmit}>
        <label>
          Correo
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
            required
          />
        </label>
        <label>
          Contraseña
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </label>
        <button type="submit" className="btn btn-park w-full">
          Entrar al panel
        </button>
      </form>
      <p className="muted">
        ¿Eres empleado nuevo? <Link to="/registro">Regístrate aquí</Link>. ·{' '}
        <Link to="/">Volver al inicio</Link>
      </p>
    </section>
  )
}
