export function chargeableHours(entry: Date, exit: Date): number {
  if (exit <= entry) return 1
  const hours = Math.ceil((exit.getTime() - entry.getTime()) / (1000 * 60 * 60))
  return hours < 1 ? 1 : hours
}

export function normalizePlate(raw: string | null | undefined): string | null {
  if (!raw?.trim()) return null
  const plate = raw
    .split('')
    .filter((c) => /[a-zA-Z0-9]/.test(c))
    .join('')
    .toUpperCase()
  return plate.length >= 3 && plate.length <= 8 ? plate : null
}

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
