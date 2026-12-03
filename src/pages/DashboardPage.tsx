import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { AlertBanner } from '../components/AlertBanner'
import { TicketReceipt } from '../components/TicketReceipt'
import { useUrbanPark } from '../context/UrbanParkContext'
import { VehicleTypes } from '../domain/types'
import {
  elapsed,
  plateHintForType,
  plateMaxLengthForEntry,
  platePatternAttrForType,
  platePlaceholderForType,
} from '../services/parkingBilling'
import { day, pesos, when } from '../services/parkFormat'
import { exportReceiptPdf } from '../services/exportReceiptPdf'
import { estimatedTotal } from '../services/parkingService'

export function DashboardPage() {
  const {
    user,
    now,
    active,
    history,
    tariffs,
    stats,
    alert,
    receipt,
    clearAlert,
    registerEntryAction,
    registerExitAction,
    updateTariffAction,
    isAdmin,
    refresh,
  } = useUrbanPark()

  const [entryPlate, setEntryPlate] = useState('')
  const [entryType, setEntryType] = useState<string>(VehicleTypes[0])
  const [exitPlate, setExitPlate] = useState('')
  const [tariffEdits, setTariffEdits] = useState<Record<string, string>>({})
  const [pdfBusy, setPdfBusy] = useState(false)
  const receiptRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const id = window.setInterval(refresh, 60_000)
    return () => window.clearInterval(id)
  }, [refresh])

  if (!user) return <Navigate to="/login" replace />

  async function onEntry(e: FormEvent) {
    e.preventDefault()
    await registerEntryAction(entryPlate, entryType)
    setEntryPlate('')
  }

  async function onExit(e: FormEvent) {
    e.preventDefault()
    if (!window.confirm('¿Registrar la salida y calcular el total a pagar?')) return
    await registerExitAction(exitPlate)
    setExitPlate('')
  }

  async function onTariff(type: string, e: FormEvent) {
    e.preventDefault()
    const raw = tariffEdits[type] ?? String(tariffs[type as keyof typeof tariffs])
    const rate = Number(raw.replace(/\D/g, ''))
    await updateTariffAction(type, rate)
  }

  async function onExportPdf() {
    if (!receipt || !receiptRef.current || pdfBusy) return
    setPdfBusy(true)
    try {
      const stamp = new Date().toISOString().slice(0, 10)
      await exportReceiptPdf(receiptRef.current, `comprobante-${receipt.plate}-${stamp}`)
    } catch {
      window.alert('No se pudo generar el PDF. Intenta de nuevo.')
    } finally {
      setPdfBusy(false)
    }
  }

  return (
    <>
      <header className="dash-head">
        <div>
          <p className="eyebrow">{day(now)}</p>
          <h1 className="section-title">
            {isAdmin ? 'Administración del parqueadero' : 'Turno de caja'}
          </h1>
          <p className="muted">
            Operación del turno: registra movimientos, consulta vehículos activos y emite
            comprobantes de cobro.
          </p>
        </div>
      </header>

      {alert ? <AlertBanner kind={alert.kind} message={alert.message} onClose={clearAlert} /> : null}

      {receipt ? (
        <section className="receipt-wrap">
          <div className="receipt-toolbar no-print">
            <h2 className="h5">Comprobante de este egreso</h2>
            <div className="receipt-actions">
              <button
                type="button"
                className="btn btn-ghost"
                disabled={pdfBusy}
                onClick={() => void onExportPdf()}
              >
                {pdfBusy ? 'Generando PDF…' : 'Descargar PDF'}
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => window.print()}>
                Imprimir
              </button>
            </div>
          </div>
          <TicketReceipt ref={receiptRef} vehicle={receipt} />
        </section>
      ) : null}

      <section className="stat-row" aria-label="Resumen del día">
        <article className="stat-card stat-inside">
          <p className="stat-label">En parqueadero</p>
          <p className="stat-value">{stats.inside}</p>
        </article>
        <article className="stat-card stat-exits">
          <p className="stat-label">Egresos de hoy</p>
          <p className="stat-value">{stats.exitsToday}</p>
        </article>
        <article className="stat-card stat-money">
          <p className="stat-label">Recaudo de hoy</p>
          <p className="stat-value">{pesos(stats.revenueToday)}</p>
        </article>
      </section>

      <div className="dash-grid">
        <div className="dash-col">
          <section className="panel">
            <h2>Registrar ingreso</h2>
            <form className="form-stack" onSubmit={onEntry}>
              <label>
                Tipo de vehículo
                <select
                  value={entryType}
                  onChange={(e) => {
                    setEntryType(e.target.value)
                    setEntryPlate('')
                  }}
                  required
                >
                  {VehicleTypes.map((type) => (
                    <option key={type} value={type}>
                      {type} · {pesos(tariffs[type])} / hora
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Placa
                <input
                  value={entryPlate}
                  onChange={(e) => setEntryPlate(e.target.value.toUpperCase())}
                  maxLength={plateMaxLengthForEntry(entryType)}
                  placeholder={platePlaceholderForType(entryType)}
                  required
                  className="plate-input"
                  pattern={platePatternAttrForType(entryType)}
                  title={plateHintForType(entryType)}
                  autoComplete="off"
                />
              </label>
              <button type="submit" className="btn btn-park w-full">
                Registrar entrada
              </button>
            </form>
          </section>

          <section className="panel">
            <h2>Registrar egreso</h2>
            <form className="form-stack" onSubmit={onExit}>
              <label>
                Placa que sale
                <input
                  value={exitPlate}
                  onChange={(e) => setExitPlate(e.target.value.toUpperCase())}
                  maxLength={8}
                  placeholder="ABC123"
                  required
                  className="plate-input"
                  pattern="[A-Za-z0-9]{3,8}"
                  title="Entre 3 y 8 letras o números (para retirar placas antiguas solo numéricas)."
                  autoComplete="off"
                />
              </label>
              <button type="submit" className="btn btn-park w-full">
                Registrar salida y cobrar
              </button>
            </form>
          </section>
        </div>

        <div className="dash-col dash-col-wide">
          <section className="panel">
            <h2>Vehículos en parqueadero ({active.length})</h2>
            {active.length === 0 ? (
              <p className="muted">No hay vehículos activos.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Placa</th>
                      <th>Tipo</th>
                      <th>Ingreso</th>
                      <th>Tiempo</th>
                      <th>Estimado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {active.map((v) => {
                      const entry = new Date(v.entryTime)
                      return (
                        <tr key={v.id}>
                          <td className="plate-cell">{v.plate}</td>
                          <td>{v.type}</td>
                          <td>{when(entry)}</td>
                          <td>{elapsed(entry, now)}</td>
                          <td>{pesos(estimatedTotal(v, now))}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="panel">
            <h2>Tarifas por hora</h2>
            <div className="tariff-edit-grid">
              {VehicleTypes.map((type) => (
                <form key={type} className="tariff-edit" onSubmit={(e) => onTariff(type, e)}>
                  <span>{type}</span>
                  <input
                    type="number"
                    min={100}
                    max={100000}
                    step={100}
                    disabled={!isAdmin}
                    value={tariffEdits[type] ?? tariffs[type]}
                    onChange={(e) =>
                      setTariffEdits((prev) => ({ ...prev, [type]: e.target.value }))
                    }
                  />
                  {isAdmin ? (
                    <button type="submit" className="btn btn-ghost btn-sm">
                      Guardar
                    </button>
                  ) : (
                    <span className="muted small">Solo lectura</span>
                  )}
                </form>
              ))}
            </div>
          </section>

          <section className="panel">
            <h2>Historial reciente</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Placa</th>
                    <th>Estado</th>
                    <th>Total</th>
                    <th>Ingreso</th>
                  </tr>
                </thead>
                <tbody>
                  {history.slice(0, 12).map((v) => (
                    <tr key={v.id}>
                      <td className="plate-cell">{v.plate}</td>
                      <td>{v.status}</td>
                      <td>{v.status === 'Retirado' ? pesos(v.totalPaid) : '—'}</td>
                      <td>{when(v.entryTime)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>

      <p className="muted small">
        <Link to="/">Volver al inicio</Link>
      </p>
    </>
  )
}
