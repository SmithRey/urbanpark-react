import type { Vehicle } from '../domain/types'
import { chargeableHours } from './parkingBilling'
import { colombiaNow } from './colombiaClock'

/** Estimación en pantalla; el cobro real lo calcula la API en SQL Server. */
export function estimatedTotal(vehicle: Vehicle, now = colombiaNow()): number {
  const hours = chargeableHours(new Date(vehicle.entryTime), now)
  return hours * vehicle.ratePerHour
}
