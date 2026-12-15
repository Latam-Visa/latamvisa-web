import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { isUuid, normalizarEstudio } from '@/lib/cotizaciones-estudio'
import { obtenerTarifasVisaServer } from '../_actions/actions'
import { EditorClient } from './_components/EditorClient'
import { PortalAdmin, type DocAdmin, type PagoAdmin } from './_components/PortalAdmin'
import { invitacionDe } from '../_actions/portal'
import { urlDescarga } from '@/lib/portal-estudio/servidor'
import { esEstadoProceso } from '@/lib/portal-estudio'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

export default async function EstudioDetallePage({ params }: { params: { id: string } }) {
  if (!isUuid(params.id)) notFound()

  const [{ data, error }, tarifas] = await Promise.all([
    supabaseAdmin.from('cotizaciones_estudio').select('*').eq('id', params.id).maybeSingle(),
    obtenerTarifasVisaServer(),
  ])

  if (error) {
    console.error('[COT-ESTUDIO] detalle:', error)
  }
  if (!data) notFound()

  const cotizacion = normalizarEstudio(data)

  // Portal del cliente: invitación, cuotas y documentos (con URLs temporales de archivos).
  const clienteId = (data.cliente_id as string | null) ?? null
  const [invitacion, { data: pagosRaw }, { data: docsRaw }] = await Promise.all([
    clienteId ? invitacionDe(clienteId) : Promise.resolve(null),
    supabaseAdmin.from('pagos_estudio').select('*').eq('cotizacion_id', params.id).order('orden'),
    supabaseAdmin.from('documentos_requeridos').select('*').eq('cotizacion_id', params.id).order('orden'),
  ])
  const { data: archivosRaw } = docsRaw?.length
    ? await supabaseAdmin.from('documentos_archivos').select('*').in('documento_id', docsRaw.map((d) => d.id)).order('subido_at')
    : { data: [] }
  const archivosUrl = await Promise.all((archivosRaw ?? []).map(async (a) => ({ ...a, url: await urlDescarga(a.path) })))
  const pagos: PagoAdmin[] = await Promise.all((pagosRaw ?? []).map(async (p) => ({
    id: p.id, orden: p.orden, concepto: p.concepto, monto: Number(p.monto), fecha_limite: p.fecha_limite,
    estado: p.estado, fecha_pago: p.fecha_pago, comprobante_at: p.comprobante_at,
    comprobante_url: p.comprobante_path ? await urlDescarga(p.comprobante_path) : null,
  })))
  const documentos: DocAdmin[] = (docsRaw ?? []).map((d) => ({
    id: d.id, nombre: d.nombre, descripcion: d.descripcion, grupo: d.grupo ?? null, prepara_latam: Boolean(d.prepara_latam), obligatorio: d.obligatorio,
    estado: d.estado, nota_admin: d.nota_admin,
    archivos: archivosUrl.filter((a) => a.documento_id === d.id)
      .map((a) => ({ id: a.id, nombre: a.nombre, tamano_bytes: a.tamano_bytes, subido_por: a.subido_por, url: a.url })),
  }))

  return (
    <div className="mx-auto w-full max-w-[1320px] space-y-6 pb-16">
      <div className="flex items-center gap-4">
        <Link
          href="/admin/cotizaciones-estudio"
          aria-label="Volver a la lista"
          className="flex shrink-0 items-center justify-center rounded-lg border border-[#E5E5E5] bg-white p-2 text-[#0A0A0A] transition-colors hover:border-[#0A0A0A]"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h2 className="font-[PPMonumentExtended] text-xl font-bold text-[#0A0A0A]">
            {cotizacion.nombre || 'Nueva cotización'}
          </h2>
          <p className="text-xs text-[#6B6B6B]">Visa de estudiante · Subclass 500</p>
        </div>
      </div>

      <EditorClient inicial={cotizacion} tarifas={tarifas} />

      <PortalAdmin
        cotizacionId={params.id}
        nombre={cotizacion.nombre}
        email={cotizacion.email}
        tieneCliente={Boolean(clienteId)}
        invitacion={invitacion}
        estadoProceso={esEstadoProceso(data.estado_proceso) ? data.estado_proceso : 'reserva'}
        pagos={pagos}
        documentos={documentos}
      />
    </div>
  )
}
