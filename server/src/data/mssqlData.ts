import {
  type VehicleRow,
  type VehicleType,
  VehicleStatus,
} from '../domain.js'
import { colombiaNow } from '../parkingBilling.js'
import { completeTariffs } from '../tariffDefaults.js'
import sql from 'mssql'
import { getPool } from '../db/pool.js'
import type { DataAccess, UserRow } from './types.js'

function mapUser(row: Record<string, unknown>): UserRow {
  return {
    id: row.Id as number,
    fullName: row.FullName as string,
    email: row.Email as string,
    passwordHash: row.PasswordHash as string,
    role: row.Role as UserRow['role'],
    createdAt: row.CreatedAt as Date | undefined,
  }
}

function mapVehicle(row: Record<string, unknown>): VehicleRow {
  return {
    id: row.Id as number,
    plate: row.Plate as string,
    type: row.VehicleType as VehicleType,
    entryTime: (row.EntryTime as Date).toISOString(),
    exitTime: row.ExitTime ? (row.ExitTime as Date).toISOString() : undefined,
    ratePerHour: Number(row.RatePerHour),
    hoursCharged: row.HoursCharged as number,
    totalPaid: Number(row.TotalPaid),
    status: row.Status as string,
  }
}

export const mssqlData: DataAccess = {
  async findUserByEmail(email) {
    const pool = await getPool()
    const result = await pool
      .request()
      .input('email', sql.NVarChar, email)
      .query('SELECT TOP 1 * FROM dbo.Users WHERE Email = @email')
    if (result.recordset.length === 0) return null
    return mapUser(result.recordset[0] as Record<string, unknown>)
  },

  async findUserById(id) {
    const pool = await getPool()
    const result = await pool.request().input('id', sql.Int, id).query('SELECT * FROM dbo.Users WHERE Id = @id')
    if (result.recordset.length === 0) return null
    return mapUser(result.recordset[0] as Record<string, unknown>)
  },

  async insertUser(row) {
    const pool = await getPool()
    const inserted = await pool
      .request()
      .input('name', sql.NVarChar, row.fullName)
      .input('email', sql.NVarChar, row.email)
      .input('hash', sql.NVarChar, row.passwordHash)
      .input('role', sql.NVarChar, row.role)
      .input('created', sql.DateTime2, row.createdAt ?? colombiaNow())
      .query(
        `INSERT INTO dbo.Users (FullName, Email, PasswordHash, Role, CreatedAt)
         OUTPUT INSERTED.*
         VALUES (@name, @email, @hash, @role, @created)`,
      )
    return mapUser(inserted.recordset[0] as Record<string, unknown>)
  },

  async countUsers() {
    const pool = await getPool()
    const result = await pool.request().query('SELECT COUNT(*) AS c FROM dbo.Users')
    return result.recordset[0].c as number
  },

  async ensureTariff(type, rate) {
    const pool = await getPool()
    await pool
      .request()
      .input('type', sql.NVarChar, type)
      .input('rate', sql.Decimal(18, 2), rate)
      .query(
        `IF NOT EXISTS (SELECT 1 FROM dbo.Tariffs WHERE VehicleType = @type)
         INSERT INTO dbo.Tariffs (VehicleType, RatePerHour) VALUES (@type, @rate)`,
      )
  },

  async getTariffs() {
    const pool = await getPool()
    const result = await pool.request().query('SELECT VehicleType, RatePerHour FROM dbo.Tariffs')
    const tariffs = {} as Record<VehicleType, number>
    for (const row of result.recordset) {
      tariffs[row.VehicleType as VehicleType] = Number(row.RatePerHour)
    }
    return completeTariffs(tariffs)
  },

  async getActiveVehicles() {
    const pool = await getPool()
    const result = await pool.request().query(
      `SELECT * FROM dbo.Vehicles WHERE Status = N'${VehicleStatus.Inside}' ORDER BY EntryTime DESC`,
    )
    return result.recordset.map((r) => mapVehicle(r as Record<string, unknown>))
  },

  async getHistory(limit) {
    const pool = await getPool()
    const result = await pool
      .request()
      .input('limit', sql.Int, limit)
      .query('SELECT TOP (@limit) * FROM dbo.Vehicles ORDER BY EntryTime DESC')
    return result.recordset.map((r) => mapVehicle(r as Record<string, unknown>))
  },

  async getStats() {
    const pool = await getPool()
    const now = colombiaNow()
    const start = new Date(now)
    start.setHours(0, 0, 0, 0)
    const end = new Date(start)
    end.setDate(end.getDate() + 1)

    const inside = await pool.request().query(
      `SELECT COUNT(*) AS c FROM dbo.Vehicles WHERE Status = N'${VehicleStatus.Inside}'`,
    )
    const today = await pool
      .request()
      .input('start', sql.DateTime2, start)
      .input('end', sql.DateTime2, end)
      .query(
        `SELECT COUNT(*) AS exits, COALESCE(SUM(TotalPaid), 0) AS revenue
         FROM dbo.Vehicles
         WHERE Status = N'${VehicleStatus.Left}' AND ExitTime >= @start AND ExitTime < @end`,
      )

    return {
      inside: inside.recordset[0].c as number,
      exitsToday: today.recordset[0].exits as number,
      revenueToday: Number(today.recordset[0].revenue),
    }
  },

  async hasActiveVehicle(plate) {
    const pool = await getPool()
    const dup = await pool
      .request()
      .input('plate', sql.NVarChar, plate)
      .query(
        `SELECT TOP 1 Id FROM dbo.Vehicles WHERE Plate = @plate AND Status = N'${VehicleStatus.Inside}'`,
      )
    return dup.recordset.length > 0
  },

  async insertVehicleEntry(plate, type, entryTime, rate, status) {
    const pool = await getPool()
    const inserted = await pool
      .request()
      .input('plate', sql.NVarChar, plate)
      .input('type', sql.NVarChar, type)
      .input('entry', sql.DateTime2, entryTime)
      .input('rate', sql.Decimal(18, 2), rate)
      .input('status', sql.NVarChar, status)
      .query(
        `INSERT INTO dbo.Vehicles (Plate, VehicleType, EntryTime, RatePerHour, HoursCharged, TotalPaid, Status)
         OUTPUT INSERTED.*
         VALUES (@plate, @type, @entry, @rate, 0, 0, @status)`,
      )
    return mapVehicle(inserted.recordset[0] as Record<string, unknown>)
  },

  async findActiveVehicleForExit(plate) {
    const pool = await getPool()
    const found = await pool
      .request()
      .input('plate', sql.NVarChar, plate)
      .query(
        `SELECT TOP 1 Id, EntryTime, RatePerHour FROM dbo.Vehicles WHERE Plate = @plate AND Status = N'${VehicleStatus.Inside}' ORDER BY EntryTime DESC`,
      )
    if (found.recordset.length === 0) return null
    const row = found.recordset[0]
    return {
      id: row.Id as number,
      entryTime: row.EntryTime as Date,
      ratePerHour: Number(row.RatePerHour),
    }
  },

  async completeVehicleExit(id, exitTime, hours, total, status) {
    const pool = await getPool()
    const updated = await pool
      .request()
      .input('id', sql.Int, id)
      .input('exit', sql.DateTime2, exitTime)
      .input('hours', sql.Int, hours)
      .input('paid', sql.Decimal(18, 2), total)
      .input('status', sql.NVarChar, status)
      .query(
        `UPDATE dbo.Vehicles
         SET ExitTime = @exit, HoursCharged = @hours, TotalPaid = @paid, Status = @status
         OUTPUT INSERTED.*
         WHERE Id = @id`,
      )
    return mapVehicle(updated.recordset[0] as Record<string, unknown>)
  },

  async updateTariffRate(type, rate) {
    const pool = await getPool()
    await pool
      .request()
      .input('type', sql.NVarChar, type)
      .input('rate', sql.Decimal(18, 2), rate)
      .query('UPDATE dbo.Tariffs SET RatePerHour = @rate WHERE VehicleType = @type')
  },

  async countVehicles() {
    const pool = await getPool()
    const result = await pool.request().query('SELECT COUNT(*) AS c FROM dbo.Vehicles')
    return result.recordset[0].c as number
  },

  async insertVehicleRaw(row) {
    const pool = await getPool()
    if (row.exitTime) {
      await pool
        .request()
        .input('plate', sql.NVarChar, row.plate)
        .input('type', sql.NVarChar, row.type)
        .input('entry', sql.DateTime2, row.entryTime)
        .input('exit', sql.DateTime2, row.exitTime)
        .input('rate', sql.Decimal(18, 2), row.rate)
        .input('hours', sql.Int, row.hours ?? 0)
        .input('paid', sql.Decimal(18, 2), row.paid ?? 0)
        .input('status', sql.NVarChar, row.status)
        .query(
          `INSERT INTO dbo.Vehicles (Plate, VehicleType, EntryTime, ExitTime, RatePerHour, HoursCharged, TotalPaid, Status)
           VALUES (@plate, @type, @entry, @exit, @rate, @hours, @paid, @status)`,
        )
      return
    }
    await pool
      .request()
      .input('plate', sql.NVarChar, row.plate)
      .input('type', sql.NVarChar, row.type)
      .input('entry', sql.DateTime2, row.entryTime)
      .input('rate', sql.Decimal(18, 2), row.rate)
      .input('status', sql.NVarChar, row.status)
      .query(
        `INSERT INTO dbo.Vehicles (Plate, VehicleType, EntryTime, RatePerHour, HoursCharged, TotalPaid, Status)
         VALUES (@plate, @type, @entry, @rate, 0, 0, @status)`,
      )
  },
}
