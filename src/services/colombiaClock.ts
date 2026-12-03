const BOGOTA = 'America/Bogota'

/** Fecha/hora actual en zona Colombia (America/Bogota). */
export function colombiaNow(): Date {
  return new Date(new Date().toLocaleString('en-US', { timeZone: BOGOTA }))
}
