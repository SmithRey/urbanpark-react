import { Link, Outlet, useLocation } from 'react-router-dom'
import { useUrbanPark } from '../context/UrbanParkContext'

export function Layout() {
  const { user, logout } = useUrbanPark()
  const location = useLocation()

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link to="/" className="brand">
          <span className="brand-mark" aria-hidden="true">
            U
          </span>
          Urban Park
        </Link>
        <nav className="topnav" aria-label="Principal">
          <Link to="/" className={location.pathname === '/' ? 'active' : undefined}>
            Inicio
          </Link>
          {user ? (
            <>
              <Link
                to="/panel"
                className={location.pathname === '/panel' ? 'active' : undefined}
              >
                Panel
              </Link>
              <span className="user-chip">
                {user.fullName} · {user.role}
              </span>
              <button type="button" className="btn btn-ghost" onClick={logout}>
                Cerrar sesión
              </button>
            </>
          ) : null}
        </nav>
      </header>
      <main className="main-content">
        <Outlet />
      </main>
      <footer className="site-footer">
        <p>Urban Park — frontend + API · SQL Server (UrbanParkDb).</p>
      </footer>
    </div>
  )
}
