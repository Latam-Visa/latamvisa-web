import { NextResponse } from 'next/server'
import { z } from 'zod'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { ESTADOS_REAGENDAMIENTO } from '@/lib/reagendamiento/schema'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const patchSchema = z.object({
  estado: z.enum(ESTADOS_REAGENDAMIENTO).optional(),
  notas_admin: z.string().max(4000).nullable().optional(),
})

export async function PATCH(
  req: Request,
  context: { params: { id: string } },
) {
  try {
    const id = context.params?.id
    if (!id || !UUID_RE.test(id)) {
      return NextResponse.json({ error: 'ID inválido.' }, { status: 400 })
    }

    const body = await req.json().catch(() => null)
    const parsed = patchSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Datos inválidos.' }, { status: 400 })
    }

    const updates: Record<string, unknown> = {}
    if (parsed.data.estado !== undefined) updates.estado = parsed.data.estado
    if (parsed.data.notas_admin !== undefined) {
      updates.notas_admin = parsed.data.notas_admin?.trim() || null
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: 'Nada que actualizar.' }, { status: 400 })
    }

    const { data, error } = await supabaseAdmin
      .from('reagendamientos')
      .update(updates)
      .eq('id', id)
      .select('id, estado, notas_admin')
      .single()

    if (error) {
      console.error('[ADMIN REAGENDAMIENTOS] update error:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ row: data })
  } catch (err: any) {
    console.error('[ADMIN REAGENDAMIENTOS] error:', err)
    return NextResponse.json({ error: 'Error interno.' }, { status: 500 })
  }
}
