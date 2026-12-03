import {
  type OperationResult,
  type VehicleRow,
  type VehicleType,
  VehicleStatus,
  VehicleTypes,
} from '../domain.js'
import { getDataAccess } from '../data/index.js'
import {
  chargeableHours,
  colombiaNow,
  normalizePlateForEntry,
  normalizePlateForLookup,
  pesos,
  when,
} from '../parkingBilling.js'

export async function getTariffs(): Promise<Record<VehicleType, number>> {
  const db = await getDataAccess()
  return db.getTariffs()
}

export async function getActive(): Promise<VehicleRow[]> {
  const db = await getDataAccess()
  return db.getActiveVehicles()
}

export async function getHistory(limit = 50): Promise<VehicleRow[]> {
  const db = await getDataAccess()
  return db.getHistory(limit)
}

export async function getStats(): Promise<{ inside: number; exitsToday: number; revenueToday: number }> {
  const db = await getDataAccess()
  return db.getStats()
}

export async function registerEntry(plateRaw: string, type: string): Promise<OperationResult> {
  if (!VehicleTypes.includes(type as VehicleType)) {
    return {
      ok: false,
      message: 'Selecciona un tipo de vehículo: carro, moto, bicicleta o camión.',
    }
  }
  const vehicleType = type as VehicleType
  const normalized = normalizePlateForEntry(plateRaw, vehicleType)
  if (normalized.plate === null) {
    return { ok: false, message: normalized.message }
  }
  const plate = normalized.plate
  const db = await getDataAccess()

  if (await db.hasActiveVehicle(plate)) {
    return {
      ok: false,
      message: `La placa ${plate} ya está en el parqueadero. Registra la salida antes de un nuevo ingreso.`,
    }
  }

  const tariffs = await db.getTariffs()
  const entryTime = colombiaNow()
  const rate = tariffs[vehicleType]

  const vehicle = await db.insertVehicleEntry(plate, vehicleType, entryTime, rate, VehicleStatus.Inside)
  return {
    ok: true,
    message: `Ingreso registrado. ${plate} · ${vehicleType} · ${when(entryTime)}. Tarifa de este ingreso: ${pesos(rate)} por hora.`,
    vehicle,
  }
}

export async function registerExit(plateRaw: string): Promise<OperationResult> {
  const plate = normalizePlateForLookup(plateRaw)
  if (!plate) {
    return {
      ok: false,
      message:
        'Escribe la placa del vehículo que sale: entre 3 y 8 letras o números.',
    }
  }

  const db = await getDataAccess()
  const found = await db.findActiveVehicleForExit(plate)
  if (!found) {
    return { ok: false, message: `No hay un vehículo activo con la placa ${plate}.` }
  }

  const exitTime = colombiaNow()
  const hours = chargeableHours(found.entryTime, exitTime)
  const total = hours * found.ratePerHour

  const vehicle = await db.completeVehicleExit(
    found.id,
    exitTime,
    hours,
    total,
    VehicleStatus.Left,
  )

  return {
    ok: true,
    message: `Salida registrada. ${plate} debe pagar ${pesos(total)}.`,
    vehicle,
  }
}

export async function updateTariff(type: string, rate: number): Promise<OperationResult> {
  if (!VehicleTypes.includes(type as VehicleType)) {
    return { ok: false, message: 'Ese tipo de vehículo no existe.' }
  }
  if (rate < 100 || rate > 100_000) {
    return { ok: false, message: 'La tarifa por hora debe estar entre $100 y $100.000.' }
  }

  const db = await getDataAccess()
  const rounded = Math.round(rate)
  await db.updateTariffRate(type as VehicleType, rounded)

  return {
    ok: true,
    message: `Tarifa de ${type} actualizada a ${pesos(rounded)} por hora. Los vehículos que ya ingresaron conservan la tarifa de su entrada.`,
  }
}