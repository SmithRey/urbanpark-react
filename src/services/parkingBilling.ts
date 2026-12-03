export function chargeableHours(entry: Date, exit: Date): number {
  if (exit <= entry) return 1
  const hours = Math.ceil((exit.getTime() - entry.getTime()) / (1000 * 60 * 60))
  return hours < 1 ? 1 : hours
}

export type PlateVehicleType = 'Carro' | 'Moto' | 'Bicicleta' | 'Camión'

const PLATE_BY_TYPE: Record<
  PlateVehicleType,
  { pattern: RegExp; patternAttr: string; placeholder: string; hint: string }
> = {
  Carro: {
    pattern: /^[A-Z]{3}\d{3}$/,
    patternAttr: '[A-Za-z]{3}[0-9]{3}',
    placeholder: 'VUS123',
    hint: 'Carro o camioneta: 3 letras y 3 números (ej. VUS123).',
  },
  Camión: {
    pattern: /^[A-Z]{3}\d{3}$/,
    patternAttr: '[A-Za-z]{3}[0-9]{3}',
    placeholder: 'TRK890',
    hint: 'Camión: 3 letras y 3 números (ej. TRK890).',
  },
  Moto: {
    pattern: /^[A-Z]{3}\d{2}[A-Z]$/,
    patternAttr: '[A-Za-z]{3}[0-9]{2}[A-Za-z]',
    placeholder: 'WUF62C',
    hint: 'Moto: 3 letras, 2 números y 1 letra (ej. WUF62C).',
  },
  Bicicleta: {
    pattern: /^BIC(00[1-9]|01[0-9]|020)$/,
    patternAttr: 'BIC(00[1-9]|01[0-9]|020)',
    placeholder: 'BIC001',
    hint: 'Bicicleta: BIC y número del 001 al 020 (ej. BIC018).',
  },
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

export function plateHintForType(type: string): string {
  return PLATE_BY_TYPE[type as PlateVehicleType]?.hint ?? 'Selecciona el tipo de vehículo.'
}

export function platePatternAttrForType(type: string): string | undefined {
  return PLATE_BY_TYPE[type as PlateVehicleType]?.patternAttr
}

export function platePlaceholderForType(type: string): string {
  return PLATE_BY_TYPE[type as PlateVehicleType]?.placeholder ?? ''
}

export function plateMaxLengthForEntry(type: string): number {
  return type === 'Bicicleta' || type === 'Carro' || type === 'Camión' || type === 'Moto' ? 6 : 8
}

export function normalizePlateForEntry(
  raw: string | null | undefined,
  type: string,
): { plate: string } | { plate: null; message: string } {
  const plate = scrubPlate(raw)
  if (!plate) {
    return { plate: null, message: 'Ingresa la placa del vehículo.' }
  }
  const rule = PLATE_BY_TYPE[type as PlateVehicleType]
  if (!rule) {
    return { plate: null, message: 'Selecciona un tipo de vehículo válido.' }
  }
  if (!rule.pattern.test(plate)) {
    return { plate: null, message: rule.hint }
  }
  return { plate }
}

/** Salida: acepta placas ya registradas (incluye formatos antiguos). */
export function normalizePlateForLookup(raw: string | null | undefined): string | null {
  return scrubPlate(raw)
}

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