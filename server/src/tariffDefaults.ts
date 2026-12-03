import { VehicleTypes, type VehicleType } from './domain.js'

export const DEFAULT_TARIFFS: Record<VehicleType, number> = {
  Carro: 3000,
  Moto: 1500,
  Bicicleta: 500,
  Camión: 6000,
}

export function completeTariffs(
  partial: Partial<Record<VehicleType, number>>,
): Record<VehicleType, number> {
  const out = { ...DEFAULT_TARIFFS }
  for (const type of VehicleTypes) {
    const value = partial[type]
    if (typeof value === 'number' && !Number.isNaN(value)) {
      out[type] = value
    }
  }
  return out
}
