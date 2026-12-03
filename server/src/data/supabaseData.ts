import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import {
  type VehicleRow,
  type VehicleType,
  VehicleStatus,
} from '../domain.js'
import { colombiaNow } from '../parkingBilling.js'
import { completeTariffs } from '../tariffDefaults.js'
import { config } from '../config.js'
import type { DataAccess, UserRow } from './types.js'

type UsersRow = {
  id: number
  full_name: string
  email: string
  password_hash: string
  role: string
  created_at: string
}

type VehiclesRow = {
  id: number
  plate: string
  vehicle_type: string
  entry_time: string
  exit_time: string | null
  rate_per_hour: number
  hours_charged: number
  total_paid: number
  status: string
}

let admin: SupabaseClient | null = null

function getAdmin(): SupabaseClient {
  if (!admin) {
    if (!config.supabaseUrl || !config.supabaseServiceRoleKey) {
      throw new Error('Faltan SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en server/.env')
    }
    admin = createClient(config.supabaseUrl, config.supabaseServiceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  }
  return admin
}

function mapUser(row: UsersRow): UserRow {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role as UserRow['role'],
    createdAt: new Date(row.created_at),
  }
}

function mapVehicle(row: VehiclesRow): VehicleRow {
  return {
    id: row.id,
    plate: row.plate,
    type: row.vehicle_type as VehicleType,
    entryTime: new Date(row.entry_time).toISOString(),
    exitTime: row.exit_time ? new Date(row.exit_time).toISOString() : undefined,
    ratePerHour: Number(row.rate_per_hour),
    hoursCharged: row.hours_charged,
    totalPaid: Number(row.total_paid),
    status: row.status,
  }
}

function colombiaDayBounds(): { start: string; end: string } {
  const now = colombiaNow()
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  const end = new Date(start)
  end.setDate(end.getDate() + 1)
  return { start: start.toISOString(), end: end.toISOString() }
}

export const supabaseData: DataAccess = {
  async findUserByEmail(email) {
    const { data, error } = await getAdmin()
      .from('users')
      .select('*')
      .eq('email', email)
      .maybeSingle()
    if (error) throw error
    if (!data) return null
    return mapUser(data as UsersRow)
  },

  async findUserById(id) {
    const { data, error } = await getAdmin().from('users').select('*').eq('id', id).maybeSingle()
    if (error) throw error
    if (!data) return null
    return mapUser(data as UsersRow)
  },

  async insertUser(row) {
    const { data, error } = await getAdmin()
      .from('users')
      .insert({
        full_name: row.fullName,
        email: row.email,
        password_hash: row.passwordHash,
        role: row.role,
        created_at: (row.createdAt ?? colombiaNow()).toISOString(),
      })
      .select()
      .single()
    if (error) throw error
    return mapUser(data as UsersRow)
  },

  async countUsers() {
    const { count, error } = await getAdmin().from('users').select('*', { count: 'exact', head: true })
    if (error) throw error
    return count ?? 0
  },

  async ensureTariff(type, rate) {
    const { data } = await getAdmin().from('tariffs').select('vehicle_type').eq('vehicle_type', type).maybeSingle()
    if (data) return
    const { error } = await getAdmin().from('tariffs').insert({ vehicle_type: type, rate_per_hour: rate })
    if (error) throw error
  },

  async getTariffs() {
    const { data, error } = await getAdmin().from('tariffs').select('vehicle_type, rate_per_hour')
    if (error) throw error
    const tariffs = {} as Record<VehicleType, number>
    for (const row of data ?? []) {
      tariffs[row.vehicle_type as VehicleType] = Number(row.rate_per_hour)
    }
    return completeTariffs(tariffs)
  },

  async getActiveVehicles() {
    const { data, error } = await getAdmin()
      .from('vehicles')
      .select('*')
      .eq('status', VehicleStatus.Inside)
      .order('entry_time', { ascending: false })
    if (error) throw error
    return (data as VehiclesRow[]).map(mapVehicle)
  },

  async getHistory(limit) {
    const { data, error } = await getAdmin()
      .from('vehicles')
      .select('*')
      .order('entry_time', { ascending: false })
      .limit(limit)
    if (error) throw error
    return (data as VehiclesRow[]).map(mapVehicle)
  },

  async getStats() {
    const { count: inside, error: insideErr } = await getAdmin()
      .from('vehicles')
      .select('*', { count: 'exact', head: true })
      .eq('status', VehicleStatus.Inside)
    if (insideErr) throw insideErr

    const { start, end } = colombiaDayBounds()
    const { data: exited, error: exitErr } = await getAdmin()
      .from('vehicles')
      .select('total_paid')
      .eq('status', VehicleStatus.Left)
      .gte('exit_time', start)
      .lt('exit_time', end)
    if (exitErr) throw exitErr

    const list = exited ?? []
    const revenueToday = list.reduce((sum, row) => sum + Number(row.total_paid), 0)

    return {
      inside: inside ?? 0,
      exitsToday: list.length,
      revenueToday,
    }
  },

  async hasActiveVehicle(plate) {
    const { data, error } = await getAdmin()
      .from('vehicles')
      .select('id')
      .eq('plate', plate)
      .eq('status', VehicleStatus.Inside)
      .limit(1)
    if (error) throw error
    return (data?.length ?? 0) > 0
  },

  async insertVehicleEntry(plate, type, entryTime, rate, status) {
    const { data, error } = await getAdmin()
      .from('vehicles')
      .insert({
        plate,
        vehicle_type: type,
        entry_time: entryTime.toISOString(),
        rate_per_hour: rate,
        hours_charged: 0,
        total_paid: 0,
        status,
      })
      .select()
      .single()
    if (error) throw error
    return mapVehicle(data as VehiclesRow)
  },

  async findActiveVehicleForExit(plate) {
    const { data, error } = await getAdmin()
      .from('vehicles')
      .select('id, entry_time, rate_per_hour')
      .eq('plate', plate)
      .eq('status', VehicleStatus.Inside)
      .order('entry_time', { ascending: false })
      .limit(1)
      .maybeSingle()
    if (error) throw error
    if (!data) return null
    return {
      id: data.id as number,
      entryTime: new Date(data.entry_time as string),
      ratePerHour: Number(data.rate_per_hour),
    }
  },

  async completeVehicleExit(id, exitTime, hours, total, status) {
    const { data, error } = await getAdmin()
      .from('vehicles')
      .update({
        exit_time: exitTime.toISOString(),
        hours_charged: hours,
        total_paid: total,
        status,
      })
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return mapVehicle(data as VehiclesRow)
  },

  async updateTariffRate(type, rate) {
    const { error } = await getAdmin()
      .from('tariffs')
      .update({ rate_per_hour: rate })
      .eq('vehicle_type', type)
    if (error) throw error
  },

  async countVehicles() {
    const { count, error } = await getAdmin().from('vehicles').select('*', { count: 'exact', head: true })
    if (error) throw error
    return count ?? 0
  },

  async insertVehicleRaw(row) {
    const payload = {
      plate: row.plate,
      vehicle_type: row.type,
      entry_time: row.entryTime.toISOString(),
      exit_time: row.exitTime?.toISOString() ?? null,
      rate_per_hour: row.rate,
      hours_charged: row.hours ?? 0,
      total_paid: row.paid ?? 0,
      status: row.status,
    }
    const { error } = await getAdmin().from('vehicles').insert(payload)
    if (error) throw error
  },
}