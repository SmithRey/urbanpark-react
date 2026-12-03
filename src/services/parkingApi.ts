import { api } from '../api/client'
import type { DashboardStats, OperationResult, ParkingStore, Vehicle } from '../domain/types'

export type DashboardPayload = {
  ok: boolean
  now: string
  tariffs: ParkingStore['tariffs']
  active: Vehicle[]
  history: Vehicle[]
  stats: DashboardStats
}

export async function fetchDashboard(): Promise<DashboardPayload> {
  return api<DashboardPayload>('/api/parking/dashboard')
}

export async function postEntry(plate: string, type: string): Promise<OperationResult> {
  return api<OperationResult>('/api/parking/entry', {
    method: 'POST',
    body: JSON.stringify({ plate, type }),
  })
}

export async function postExit(plate: string): Promise<OperationResult> {
  return api<OperationResult>('/api/parking/exit', {
    method: 'POST',
    body: JSON.stringify({ plate }),
  })
}

export async function patchTariff(type: string, rate: number): Promise<OperationResult> {
  return api<OperationResult>(`/api/parking/tariffs/${encodeURIComponent(type)}`, {
    method: 'PATCH',
    body: JSON.stringify({ rate }),
  })
}
