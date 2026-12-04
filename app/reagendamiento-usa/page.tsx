import type { Metadata } from 'next'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import ReagendamientoForm from './_components/ReagendamientoForm'
import type { PrecioReagendamiento } from '@/lib/reagendamiento/schema'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

export const metadata: Metadata = {
  title: 'Reagendamiento de cita — Visa de EE.UU. | LATAM VISA',
  description:
    '¿Tu cita de visa de EE.UU. en Australia quedó para dentro de meses? Buscamos una más pronto por ti en Sydney, Melbourne, Perth o Canberra.',
  alternates: { canonical: 'https://www.latamvisatravel.com/reagendamiento-usa' },
}

async function obtenerPreciosIniciales(): Promise<PrecioReagendamiento[]> {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    if (!url || !anonKey) return []
    const sb = createSupabaseClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
    const { data, error } = await sb
      .from('reagendamiento_precios')
      .select('num_ciudades, precio_primera_persona_aud, precio_persona_adicional_aud, activo')
      .eq('activo', true)
      .order('num_ciudades', { ascending: true })

    if (error || !data) return []
    return data.map((row) => ({
      num_ciudades: Number(row.num_ciudades),
      precio_primera_persona_aud: Number(row.precio_primera_persona_aud),
      precio_persona_adicional_aud: Number(row.precio_persona_adicional_aud),
      activo: Boolean(row.activo),
    }))
  } catch {
    return []
  }
}

export default async function ReagendamientoUsaPage() {
  const preciosIniciales = await obtenerPreciosIniciales()
  return <ReagendamientoForm initialPrices={preciosIniciales} />
}
