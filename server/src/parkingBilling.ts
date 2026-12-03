export function chargeableHours(entry: Date, exit: Date): number {
  if (exit <= entry) return 1
  const hours = Math.ceil((exit.getTime() - entry.getTime()) / (1000 * 60 * 60))
  return hours < 1 ? 1 : hours
}

function scrubPlate(raw: string | null | undefined): string | null {
  if (!raw?.trim()) return null
  const plate = raw
    .split('')
    .filter((c) => /[a-zA-Z0-9]/.test(c))
    .join('')
    .toUpperCase()
  return plate.length >= 3 && plate.length <= 8 ? plate : null
}

/** Ingreso: debe incluir letras y números. */
export function normalizePlate(raw: string | null | undefined): string | null {
  const plate = scrubPlate(raw)
  if (!plate) return null
  if (!/[A-Z]/.test(plate) || !/[0-9]/.test(plate)) return null
  return plate
}

/** Salida / búsqueda: acepta placas ya registradas con formato antiguo (solo números). */
export function normalizePlateForLookup(raw: string | null | undefined): string | null {
  return scrubPlate(raw)
}

export const PLATE_VALIDATION_HINT =
  'La placa debe tener entre 3 y 8 caracteres, con al menos una letra y un número (ej. ABC123, MOT45B).'

export function colombiaNow(): Date {
  return new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Bogota' }))
}

export function pesos(value: number): string {
  return `$${Math.round(value).toLocaleString('es-CO')}`
}

export function when(value: Date): string {
  return value.toLocaleString('es-CO', {
    timeZone: 'America/Bogota',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}
