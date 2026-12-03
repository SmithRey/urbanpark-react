import { Link } from 'react-router-dom'
import { useUrbanPark } from '../context/UrbanParkContext'
import { VehicleTypes } from '../domain/types'
import { pesos } from '../services/parkFormat'
import { AlertBanner } from '../components/AlertBanner'

export function HomePage() {
  const { user, tariffs, alert, clearAlert } = useUrbanPark()

  return (
    <>
      {alert ? <AlertBanner kind={alert.kind} message={alert.message} onClose={clearAlert} /> : null}

      <section className="hero hero-spotlight">
        <div className="hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">Urban Park</p>
            <p className="hero-badge">Parqueadero inteligente · 24/7</p>
            <h1 className="display-title">
              Entra, estaciona y paga{' '}
              <span className="title-accent">sin complicaciones</span>
            </h1>
            <p className="lead-copy hero-lead">
              Control total de tu parqueadero: placa, tipo de vehículo y cobro por hora en segundos.
              Al salir, el total y el comprobante listos para el cliente.
            </p>
            <div className="hero-pills" aria-label="Ventajas principales">
              <span className="hero-pill">Entrada en 10 segundos</span>
              <span className="hero-pill">Cobro justo por hora</span>
              <span className="hero-pill">Comprobante al instante</span>
            </div>
            {!user ? (
              <div className="hero-cta">
                <Link to="/login?rol=empleado" className="btn btn-park btn-lg">
                  Empezar turno
                </Link>
                <Link to="/login?rol=admin" className="btn btn-ghost btn-lg">
                  Soy administrador
                </Link>
              </div>
            ) : null}
            <ul className="rule-list hero-list">
              <li>Carro, moto, bicicleta y camión con tarifa visible.</li>
              <li>Panel en vivo: quién está dentro y cuánto lleva.</li>
              <li>Recaudo del día siempre a la mano.</li>
            </ul>
          </div>
          <div className="hero-visual" aria-hidden="true">
            <div className="hero-card hero-card-a">Entrada · placa y tipo</div>
            <div className="hero-card hero-card-b">Panel · vehículos activos</div>
            <div className="hero-card hero-card-c">Salida · comprobante</div>
          </div>
        </div>
      </section>

      {user ? (
        <div className="session-banner">
          <span>
            Hay un turno abierto como <strong>{user.role}</strong>.
          </span>
          <Link to="/panel" className="btn btn-park">
            Continuar en el panel
          </Link>
        </div>
      ) : null}

      <section className="section-block" aria-labelledby="roles-titulo">
        <h2 id="roles-titulo" className="section-title">
          Registro e inicio de sesión por rol
        </h2>
        <div className="two-col">
          <article className="role-card role-card-admin">
            <h3>Administrador</h3>
            <p>
              Registra ingresos y salidas, consulta el recaudo del día y modifica la tarifa por hora
              de cada tipo de vehículo.
            </p>
            <p className="muted small">
              Las cuentas admin no se registran en público; en esta versión local usa la cuenta demo.
            </p>
            <Link to="/login?rol=admin" className="btn btn-light">
              Iniciar sesión
            </Link>
          </article>
          <article className="role-card role-card-staff">
            <h3>Empleado</h3>
            <p>
              Registra la placa al entrar y cobra la salida. Puede consultar las tarifas, pero no
              cambiarlas.
            </p>
            <div className="btn-row">
              <Link to="/registro" className="btn btn-light">
                Registrarse como empleado
              </Link>
              <Link to="/login?rol=empleado" className="btn btn-outline-light">
                Iniciar sesión
              </Link>
            </div>
          </article>
        </div>
      </section>

      <section className="section-block" aria-labelledby="tarifas-titulo">
        <h2 id="tarifas-titulo" className="section-title">
          Tarifas vigentes
        </h2>
        <div className="tariff-grid">
          {VehicleTypes.map((type) => (
            <article key={type} className="tariff-card">
              <h3>{type}</h3>
              <p>
                {pesos(tariffs[type])} <small>/ hora</small>
              </p>
            </article>
          ))}
        </div>
      </section>
    </>
  )
}
