import { forwardRef } from 'react'
import type { Vehicle } from '../domain/types'
import { hoursLabel, pesos, when } from '../services/parkFormat'

type Props = {
  vehicle: Vehicle
}

export const TicketReceipt = forwardRef<HTMLElement, Props>(function TicketReceipt(
  { vehicle },
  ref,
) {
  return (
    <article ref={ref} className="ticket">
      <header className="ticket-head">
        <span className="brand-mark" aria-hidden="true">
          U
        </span>
        <div>
          <strong>Urban Park</strong>
          <small>Comprobante de salida</small>
        </div>
      </header>
      <p className="ticket-plate">{vehicle.plate}</p>
      <p className="ticket-type">{vehicle.type}</p>
      <dl className="ticket-rows">
        <div>
          <dt>Ingreso</dt>
          <dd>{when(vehicle.entryTime)}</dd>
        </div>
        <div>
          <dt>Egreso</dt>
          <dd>{vehicle.exitTime ? when(vehicle.exitTime) : '—'}</dd>
        </div>
        <div>
          <dt>Tiempo cobrado</dt>
          <dd>{hoursLabel(vehicle.hoursCharged)}</dd>
        </div>
        <div>
          <dt>Tarifa por hora</dt>
          <dd>{pesos(vehicle.ratePerHour)}</dd>
        </div>
      </dl>
      <p className="ticket-total">
        <span>Total a pagar</span>
        <strong>{pesos(vehicle.totalPaid)}</strong>
      </p>
      <p className="ticket-note">
        Cobro por hora según la tarifa vigente al momento del ingreso. Gracias por utilizar
        nuestro parqueadero.
      </p>
    </article>
  )
})
