import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

let client: SupabaseClient | null = null

/** Cliente público (anon/publishable). La app usa la API Express; esto queda listo para extensiones en el cliente. */
export function getSupabaseClient(): SupabaseClient | null {
  if (!url?.trim() || !anonKey?.trim()) return null
  if (!client) {
    client = createClient(url, anonKey)
  }
  return client
}

export function isSupabaseConfigured(): boolean {
  return Boolean(url?.trim() && anonKey?.trim())
}