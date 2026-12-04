import fs from 'fs'
import path from 'path'
import type { Metadata } from 'next'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { parseTermsMarkdown } from '@/lib/reagendamiento/markdown'
import type { PrecioReagendamiento } from '@/lib/reagendamiento/schema'
import TerminosClient from './_components/TerminosClient'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

export const metadata: Metadata = {
  title: 'Términos y Condiciones — Reagendamiento Visa EE.UU. | LATAM VISA',
  description: 'Revisa y acepta los términos y condiciones antes de continuar al pago.',
  robots: { index: false, follow: false },
}

async function obtenerPrecios(): Promise<PrecioReagendamiento[]> {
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
    return data.map((r) => ({
      num_ciudades: Number(r.num_ciudades),
      precio_primera_persona_aud: Number(r.precio_primera_persona_aud),
      precio_persona_adicional_aud: Number(r.precio_persona_adicional_aud),
      activo: Boolean(r.activo),
    }))
  } catch {
    return []
  }
}

export default async function TerminosReagendamientoPage() {
  const filePath = path.join(process.cwd(), 'content', 'terminos-reagendamiento.md')
  const markdown = fs.readFileSync(filePath, 'utf8')
  const blocks = parseTermsMarkdown(markdown)
  const precios = await obtenerPrecios()

  return <TerminosClient blocks={blocks} prices={precios} />
}
