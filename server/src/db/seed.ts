import bcrypt from 'bcryptjs'
import { config } from '../config.js'
import { getDataAccess } from '../data/index.js'
import { Roles, VehicleStatus, VehicleTypes } from '../domain.js'
import { colombiaNow } from '../parkingBilling.js'

const DEMO = [
  { fullName: 'Administrador Demo', email: 'admin@urbanpark.com', password: 'Admin123!', role: Roles.Admin },
  { fullName: 'Caja Demo', email: 'caja@urbanpark.com', password: 'Empleado123!', role: Roles.Employee },
]

export async function ensureSchemaAndSeed(): Promise<void> {
  const db = await getDataAccess()

  for (const type of VehicleTypes) {
    const rate =
      type === 'Carro' ? 3000 : type === 'Moto' ? 1500 : type === 'Bicicleta' ? 500 : 6000
    await db.ensureTariff(type, rate)
  }

  if (config.seedDemo && (await db.countUsers()) === 0) {
    const now = colombiaNow()
    for (const u of DEMO) {
      const hash = await bcrypt.hash(u.password, 10)
      await db.insertUser({
        fullName: u.fullName,
        email: u.email,
        passwordHash: hash,
        role: u.role,
        createdAt: now,
      })
    }
  }

  if (config.seedDemo && (await db.countVehicles()) === 0) {
    const now = colombiaNow()
    const demos = [
      { plate: 'ABC123', type: 'Carro' as const, entry: new Date(now.getTime() - (2 * 60 + 10) * 60 * 1000), rate: 3000 },
      { plate: 'MOT45B', type: 'Moto' as const, entry: new Date(now.getTime() - 40 * 60 * 1000), rate: 1500 },
      { plate: 'BIC018', type: 'Bicicleta' as const, entry: new Date(now.getTime() - 15 * 60 * 1000), rate: 500 },
    ]
    for (const d of demos) {
      await db.insertVehicleRaw({
        plate: d.plate,
        type: d.type,
        entryTime: d.entry,
        rate: d.rate,
        status: VehicleStatus.Inside,
      })
    }
    const truckEntry = new Date(now.getTime() - 5 * 60 * 60 * 1000)
    const truckExit = new Date(truckEntry.getTime() + 2 * 60 * 60 * 1000)
    await db.insertVehicleRaw({
      plate: 'TRK890',
      type: 'Camión',
      entryTime: truckEntry,
      exitTime: truckExit,
      rate: 6000,
      hours: 2,
      paid: 12000,
      status: VehicleStatus.Left,
    })
  }
}