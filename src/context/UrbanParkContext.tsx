import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { ApiError } from '../api/client'
import {
  type DashboardStats,
  type OperationResult,
  type SessionUser,
  type Vehicle,
  type VehicleType,
  VehicleTypes,
} from '../domain/types'
import {
  canEditTariffs,
  fetchMe,
  login as authLogin,
  logout as authLogout,
  registerEmployee as authRegisterEmployee,
} from '../services/authService'
import { normalizePlateForEntry, normalizePlateForLookup } from '../services/parkingBilling'
import { fetchDashboard, patchTariff, postEntry, postExit } from '../services/parkingApi'

type Alert = {
  kind: 'success' | 'danger'
  message: string
}

const emptyTariffs = (): Record<VehicleType, number> =>
  Object.fromEntries(VehicleTypes.map((t) => [t, 0])) as Record<VehicleType, number>

type UrbanParkContextValue = {
  user: SessionUser | null
  bootstrapping: boolean
  tariffs: Record<VehicleType, number>
  now: Date
  active: Vehicle[]
  history: Vehicle[]
  stats: DashboardStats
  alert: Alert | null
  receipt: Vehicle | null
  login: (email: string, password: string) => Promise<OperationResult>
  logout: () => void
  registerEmployee: (
    fullName: string,
    email: string,
    password: string,
    confirm: string,
  ) => Promise<OperationResult>
  registerEntryAction: (plate: string, type: string) => Promise<void>
  registerExitAction: (plate: string) => Promise<void>
  updateTariffAction: (type: string, rate: number) => Promise<void>
  clearAlert: () => void
  refresh: () => Promise<void>
  loadPublicTariffs: () => Promise<void>
  isAdmin: boolean
}

const UrbanParkContext = createContext<UrbanParkContextValue | null>(null)

export function UrbanParkProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null)
  const [bootstrapping, setBootstrapping] = useState(true)
  const [tariffs, setTariffs] = useState<Record<VehicleType, number>>(emptyTariffs)
  const [now, setNow] = useState(() => new Date())
  const [active, setActive] = useState<Vehicle[]>([])
  const [history, setHistory] = useState<Vehicle[]>([])
  const [stats, setStats] = useState<DashboardStats>({
    inside: 0,
    exitsToday: 0,
    revenueToday: 0,
  })
  const [alert, setAlert] = useState<Alert | null>(null)
  const [receipt, setReceipt] = useState<Vehicle | null>(null)

  const applyParkingResult = useCallback((result: OperationResult) => {
    setAlert({ kind: result.ok ? 'success' : 'danger', message: result.message })
    if (result.ok && result.vehicle?.status === 'Retirado') {
      setReceipt(result.vehicle)
    }
  }, [])

  const refresh = useCallback(async () => {
    const data = await fetchDashboard()
    setTariffs(data.tariffs)
    setActive(data.active)
    setHistory(data.history)
    setStats(data.stats)
    setNow(new Date(data.now))
  }, [])

  const loadPublicTariffs = useCallback(async () => {
    try {
      const data = await fetch('/api/public/tariffs').then((r) => r.json())
      if (data.tariffs) setTariffs(data.tariffs)
    } catch {
      /* landing sin API */
    }
  }, [])

  useEffect(() => {
    ;(async () => {
      try {
        const me = await fetchMe()
        setUser(me)
        if (me) await refresh()
        else await loadPublicTariffs()
      } catch {
        await loadPublicTariffs()
      } finally {
        setBootstrapping(false)
      }
    })()
  }, [refresh, loadPublicTariffs])

  const login = useCallback(
    async (email: string, password: string) => {
      try {
        const result = await authLogin(email, password)
        if (result.ok && result.user) {
          setUser(result.user)
          setAlert({ kind: 'success', message: result.message })
          await refresh()
        } else {
          setAlert({ kind: 'danger', message: result.message })
        }
        return result
      } catch (e) {
        const message =
          e instanceof ApiError ? e.message : 'No se pudo conectar con la API. ¿Está corriendo el servidor?'
        setAlert({ kind: 'danger', message })
        return { ok: false, message }
      }
    },
    [refresh],
  )

  const logout = useCallback(() => {
    authLogout()
    setUser(null)
    setReceipt(null)
    setAlert(null)
    setActive([])
    setHistory([])
    void loadPublicTariffs()
  }, [loadPublicTariffs])

  const registerEmployee = useCallback(
    async (fullName: string, email: string, password: string, confirm: string) => {
      try {
        const result = await authRegisterEmployee(fullName, email, password, confirm)
        setAlert({ kind: result.ok ? 'success' : 'danger', message: result.message })
        return result
      } catch (e) {
        const message = e instanceof ApiError ? e.message : 'No se pudo registrar. Revisa la API y la base de datos.'
        setAlert({ kind: 'danger', message })
        return { ok: false, message }
      }
    },
    [],
  )

  const registerEntryAction = useCallback(
    async (plate: string, type: string) => {
      const normalized = normalizePlateForEntry(plate, type)
      if (normalized.plate === null) {
        setAlert({ kind: 'danger', message: normalized.message })
        return
      }
      try {
        const result = await postEntry(plate, type)
        applyParkingResult(result)
        if (result.ok) await refresh()
      } catch (e) {
        setAlert({
          kind: 'danger',
          message: e instanceof ApiError ? e.message : 'Error al registrar ingreso.',
        })
      }
    },
    [applyParkingResult, refresh],
  )

  const registerExitAction = useCallback(
    async (plate: string) => {
      if (!normalizePlateForLookup(plate)) {
        setAlert({
          kind: 'danger',
          message: 'Escribe la placa del vehículo que sale: entre 3 y 8 letras o números.',
        })
        return
      }
      try {
        const result = await postExit(plate)
        applyParkingResult(result)
        if (result.ok) await refresh()
      } catch (e) {
        setAlert({
          kind: 'danger',
          message: e instanceof ApiError ? e.message : 'Error al registrar egreso.',
        })
      }
    },
    [applyParkingResult, refresh],
  )

  const updateTariffAction = useCallback(
    async (type: string, rate: number) => {
      if (!canEditTariffs(user?.role)) {
        setAlert({
          kind: 'danger',
          message: 'Solo el administrador puede cambiar las tarifas.',
        })
        return
      }
      try {
        const result = await patchTariff(type, rate)
        applyParkingResult(result)
        if (result.ok) await refresh()
      } catch (e) {
        setAlert({
          kind: 'danger',
          message: e instanceof ApiError ? e.message : 'Error al actualizar tarifa.',
        })
      }
    },
    [applyParkingResult, refresh, user?.role],
  )

  const value = useMemo(
    (): UrbanParkContextValue => ({
      user,
      bootstrapping,
      tariffs,
      now,
      active,
      history,
      stats,
      alert,
      receipt,
      login,
      logout,
      registerEmployee,
      registerEntryAction,
      registerExitAction,
      updateTariffAction,
      clearAlert: () => setAlert(null),
      refresh,
      loadPublicTariffs,
      isAdmin: canEditTariffs(user?.role),
    }),
    [
      user,
      bootstrapping,
      tariffs,
      now,
      active,
      history,
      stats,
      alert,
      receipt,
      login,
      logout,
      registerEmployee,
      registerEntryAction,
      registerExitAction,
      updateTariffAction,
      refresh,
      loadPublicTariffs,
    ],
  )

  return <UrbanParkContext.Provider value={value}>{children}</UrbanParkContext.Provider>
}

export function useUrbanPark(): UrbanParkContextValue {
  const ctx = useContext(UrbanParkContext)
  if (!ctx) throw new Error('useUrbanPark debe usarse dentro de UrbanParkProvider')
  return ctx
}
