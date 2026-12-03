import type { Role, VehicleRow, VehicleType } from '../domain.js'

export type UserRow = {
  id: number
  fullName: string
  email: string
  passwordHash: string
  role: Role
  createdAt?: Date
}

export type DayStats = {
  inside: number
  exitsToday: number
  revenueToday: number
}

export type DataAccess = {
  findUserByEmail(email: string): Promise<UserRow | null>
  findUserById(id: number): Promise<UserRow | null>
  insertUser(row: Omit<UserRow, 'id'>): Promise<UserRow>
  countUsers(): Promise<number>
  ensureTariff(type: VehicleType, rate: number): Promise<void>
  getTariffs(): Promise<Record<VehicleType, number>>
  getActiveVehicles(): Promise<VehicleRow[]>
  getHistory(limit: number): Promise<VehicleRow[]>
  getStats(): Promise<DayStats>
  hasActiveVehicle(plate: string): Promise<boolean>
  insertVehicleEntry(
    plate: string,
    type: VehicleType,
    entryTime: Date,
    rate: number,
    status: string,
  ): Promise<VehicleRow>
  findActiveVehicleForExit(plate: string): Promise<{
    id: number
    entryTime: Date
    ratePerHour: number
  } | null>
  completeVehicleExit(
    id: number,
    exitTime: Date,
    hours: number,
    total: number,
    status: string,
  ): Promise<VehicleRow>
  updateTariffRate(type: VehicleType, rate: number): Promise<void>
  countVehicles(): Promise<number>
  insertVehicleRaw(row: {
    plate: string
    type: VehicleType
    entryTime: Date
    exitTime?: Date
    rate: number
    hours?: number
    paid?: number
    status: string
  }): Promise<void>
}