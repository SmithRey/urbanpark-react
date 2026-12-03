export const VehicleStatus = {
  Inside: 'En parqueadero',
  Left: 'Retirado',
} as const

export type VehicleStatusValue =
  (typeof VehicleStatus)[keyof typeof VehicleStatus]

export const VehicleTypes = ['Carro', 'Moto', 'Bicicleta', 'Camión'] as const

export type VehicleType = (typeof VehicleTypes)[number]

export const Roles = {
  Admin: 'Administrador',
  Employee: 'Empleado',
} as const

export type Role = (typeof Roles)[keyof typeof Roles]

export type Vehicle = {
  id: number
  plate: string
  type: VehicleType
  entryTime: string
  exitTime?: string
  ratePerHour: number
  hoursCharged: number
  totalPaid: number
  status: VehicleStatusValue
}

export type ParkingStore = {
  tariffs: Record<VehicleType, number>
  vehicles: Vehicle[]
}

export type OperationResult = {
  ok: boolean
  message: string
  vehicle?: Vehicle
}

export type SessionUser = {
  id: number
  fullName: string
  email: string
  role: Role
}

export type DashboardStats = {
  inside: number
  exitsToday: number
  revenueToday: number
}
