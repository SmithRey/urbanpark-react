import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { AlertBanner } from '../components/AlertBanner'
import { useUrbanPark } from '../context/UrbanParkContext'

export function RegisterPage() {
  const { user, registerEmployee, alert, clearAlert } = useUrbanPark()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [done, setDone] = useState(false)

  if (user) return <Navigate to="/panel" replace />

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const result = await registerEmployee(fullName, email, password, confirm)
    if (result.ok) setDone(true)
  }

  return (
    <section className="auth-panel">
      <h1 className="section-title">Registro de empleado</h1>
      <p className="muted">Solo se crean perfiles de caja. Los administradores usan cuenta demo o las que agregues manualmente en código.</p>
      {alert ? <AlertBanner kind={alert.kind} message={alert.message} onClose={clearAlert} /> : null}
      {done ? (
        <p>
          Cuenta lista. <Link to="/login?rol=empleado">Inicia sesión</Link>
        </p>
      ) : (
        <form className="form-stack" onSubmit={onSubmit}>
          <label>
            Nombre completo
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              minLength={3}
            />
          </label>
          <label>
            Correo
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label>
            Contraseña
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
            />
          </label>
          <label>
            Confirmar contraseña
            <input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
            />
          </label>
          <button type="submit" className="btn btn-park w-full">
            Crear cuenta
          </button>
        </form>
      )}
      <p className="muted">
        <Link to="/">Volver al inicio</Link>
      </p>
    </section>
  )
}
