import { NextResponse } from 'next/server'
import { z } from 'zod'
import { BUCKET, estadoActual } from '@/lib/finanzas/datos'
import { extraerArchivo, type Extraccion, type MotivoErrorExtraccion } from '@/lib/finanzas/claude'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

const MAX_BYTES = 10 * 1024 * 1024

function mensajePorMotivo(motivo: MotivoErrorExtraccion): string {
  switch (motivo) {
    case 'timeout':
      return 'El archivo tardó demasiado en analizarse. Si es un extracto PDF largo, prueba subiendo un pantallazo del resumen o solo el último mes.'
    case 'muy_grande':
      return 'Este PDF es demasiado largo o pesado para leerlo de una sola vez. Prueba subiendo un pantallazo o un extracto más corto.'
    case 'formato':
      return 'Formato no compatible. Sube una imagen PNG, JPG o un PDF.'
    default:
      return 'No pudimos analizar este archivo en este momento. Intenta de nuevo o agrégalo a mano.'
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null)
    const subidaId = typeof body?.subidaId === 'string' ? body.subidaId : ''
    const forzar = body?.forzar === true
    if (!z.string().uuid().safeParse(subidaId).success) {
      return NextResponse.json({ ok: false, error: 'Solicitud inválida.' }, { status: 400 })
    }

    const e = await estadoActual()
    if (!e.user || !e.perfil) {
      return NextResponse.json({ ok: false, error: 'Tu sesión terminó. Vuelve a entrar.' }, { status: 401 })
    }

    const { data: fila } = await e.supabase
      .from('fin_uploads')
      .select('*')
      .eq('id', subidaId)
      .maybeSingle()

    if (!fila || fila.file_deleted_at) {
      return NextResponse.json({ ok: false, error: 'No encontramos el archivo.' }, { status: 404 })
    }

    const extraido = fila.extracted as Extraccion | null
    // Si ya tiene el análisis completo (con resumen_periodo o diagnostico) y no se pide forzar, devolvemos caché.
    if (!forzar && fila.status === 'extraido' && extraido && (extraido.resumen_periodo || extraido.diagnostico)) {
      return NextResponse.json({ ok: true, datos: extraido, manual: false })
    }

    const { data: blob, error: dlError } = await e.supabase.storage.from(BUCKET).download(fila.storage_path)
    if (dlError || !blob) {
      return NextResponse.json({ ok: false, error: 'El archivo todavía no terminó de subir. Intenta de nuevo.' }, { status: 400 })
    }
    if (blob.size > MAX_BYTES) {
      return NextResponse.json({ ok: false, error: 'El archivo pesa más de 10 MB.' }, { status: 413 })
    }

    const r = await extraerArchivo(Buffer.from(await blob.arrayBuffer()), fila.mime)

    if (r.ok) {
      await e.supabase
        .from('fin_uploads')
        .update({ status: 'extraido', extracted: r.datos })
        .eq('id', fila.id)
      return NextResponse.json({ ok: true, datos: r.datos, manual: false })
    }

    // Errores temporales o PDF demasiado largo: dejamos estado 'subido' para que pueda reintentar o borrar.
    if (r.motivo === 'timeout' || r.motivo === 'muy_grande' || r.motivo === 'error') {
      return NextResponse.json({ ok: false, error: mensajePorMotivo(r.motivo) }, { status: r.motivo === 'timeout' ? 504 : 422 })
    }

    // Archivo legible pero sin formato extraíble -> ofrecer carga manual.
    await e.supabase
      .from('fin_uploads')
      .update({ status: 'manual', extracted: null })
      .eq('id', fila.id)
    return NextResponse.json({ ok: true, datos: null, manual: true })
  } catch (err) {
    const e = err as { name?: string }
    console.error('[FINANZAS] /api/finanzas/extraer error', { tipo: e?.name ?? 'Error' })
    return NextResponse.json(
      { ok: false, error: 'Ocurrió un error al analizar el documento. Intenta de nuevo.' },
      { status: 500 },
    )
  }
}
