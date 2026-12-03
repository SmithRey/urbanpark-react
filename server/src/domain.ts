export const VehicleStatus = {
  Inside: 'En parqueadero',
  Left: 'Retirado',
} as const

export const VehicleTypes = ['Carro', 'Moto', 'Bicicleta', 'Camión'] as const
export type VehicleType = (typeof VehicleTypes)[number]

export const Roles = {
  Admin: 'Administrador',
  Employee: 'Empleado',
} as const

export type Role = (typeof Roles)[keyof typeof Roles]

export type SessionUser = {
  id: number
  fullName: string
  email: string
  role: Role
}

export type VehicleRow = {
  id: number
  plate: string
  type: VehicleType
  entryTime: string
  exitTime?: string
  ratePerHour: number
  hoursCharged: number
  totalPaid: number
  status: string
}

export type OperationResult = {
  ok: boolean
  message: string
  vehicle?: VehicleRow
}
