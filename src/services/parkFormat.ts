const esCo = new Intl.NumberFormat('es-CO', {
  maximumFractionDigits: 0,
})

export function pesos(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return '—'
  return `$${esCo.format(Math.round(value))}`
}

export function when(value: Date | string): string {
  const date = typeof value === 'string' ? new Date(value) : value
  return date.toLocaleString('es-CO', {
    timeZone: 'America/Bogota',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

export function day(value: Date): string {
  const text = value.toLocaleDateString('es-CO', {
    timeZone: 'America/Bogota',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function hoursLabel(hours: number): string {
  return hours === 1 ? '1 hora' : `${hours} horas`
}
