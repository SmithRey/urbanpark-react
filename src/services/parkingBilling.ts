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

/** Salida: permite retirar placas registradas antes con formato inválido. */
export function normalizePlateForLookup(raw: string | null | undefined): string | null {
  return scrubPlate(raw)
}

export const PLATE_VALIDATION_HINT =
  'La placa debe tener entre 3 y 8 caracteres, con al menos una letra y un número (ej. ABC123, MOT45B).'

export function elapsed(entry: Date, now: Date): string {
  let ms = now.getTime() - entry.getTime()
  if (ms < 0) ms = 0
  const minutes = Math.floor(ms / (1000 * 60))
  const totalHours = Math.floor(minutes / 60)
  const remMin = minutes % 60

  if (minutes < 1) return 'menos de 1 min'
  if (totalHours < 1) return `${minutes} min`
  if (remMin === 0) return `${totalHours} h`
  return `${totalHours} h ${remMin} min`
}
