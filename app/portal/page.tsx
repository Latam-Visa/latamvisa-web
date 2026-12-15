import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Check, ChevronDown } from 'lucide-react'
import { usuarioActual } from '@/lib/portal/supabase'
import {
  DATOS_CUENTA, ETAPAS, FRASE_ANCLA, PASOS_GLOBAL66, WHATSAPP_NUMERO, WHATSAPP_TEXTO,
  aud, fechaCorta, fechaLarga, primerNombre,
  type ArchivoDoc, type ClientePortal, type CotizacionCliente, type DocumentoEstudio, type PagoEstudio,
} from '@/lib/portal-estudio'
import { vincularPorCorreo } from '@/lib/portal-estudio/servidor'
import { salirPortal } from './acciones'
import { Copiar, FilaArchivo, SubirArchivos } from './_componentes/Cliente'
import { btnPrimario, btnSecundario, tarjeta, titulo, WHATSAPP } from '@/app/(portal)/_componentes/ui'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

const BADGE_DOC: Record<string, { texto: string; cls: string }> = {
  pendiente: { texto: 'Pendiente', cls: 'bg-[#0d2b0d]/5 text-[#0d2b0d]/70' },
  subido: { texto: 'En revisión', cls: 'bg-amber-100 text-amber-900' },
  revisado: { texto: 'Revisado', cls: 'bg-[#C8FF00] text-[#0d2b0d]' },
  rechazado: { texto: 'Hay que corregirlo', cls: 'bg-red-100 text-red-800' },
}

function Seccion({ id, titulo: t, children }: { id: string; titulo: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="space-y-3">
      <h2 id={id} className={`${titulo} text-base sm:text-lg`}>{t}</h2>
      {children}
    </section>
  )
}

export default async function PortalPage() {
  const { supabase, user } = await usuarioActual()
  if (!user) redirect('/portal/login')

  // Todo con la sesión del cliente: lo filtra RLS, no este código.
  const { data: cliente } = await supabase
    .from('clientes_portal').select('id, user_id, nombre, email, telefono, invite_expira_at, activado_at').maybeSingle<ClientePortal>()
  const { data: cotizaciones } = await supabase
    .from('cotizaciones_estudio_cliente').select('*').order('created_at', { ascending: false }).limit(1)
  const cot = (cotizaciones?.[0] ?? null) as CotizacionCliente | null

  // Cuenta anterior con el mismo correo de una invitación pendiente: se liga sola.
  if (!cliente && (await vincularPorCorreo(user.id, user.email, Boolean(user.email_confirmed_at)))) redirect('/portal')

  const nombre = primerNombre(cliente?.nombre || cot?.nombre || '')

  const Encabezado = (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className={`${titulo} text-xl sm:text-2xl`}>{nombre ? `Hola, ${nombre}` : 'Hola'}</h1>
        <p className="mt-1 text-sm text-[#0d2b0d]/70 break-words">{user.email}</p>
      </div>
      <form action={salirPortal}>
        <button type="submit" className="min-h-[44px] rounded-xl border border-[#0d2b0d]/15 bg-white px-4 text-sm font-semibold text-[#0d2b0d] hover:border-[#0d2b0d]/40">
          Cerrar sesión
        </button>
      </form>
    </div>
  )

  if (!cliente || !cot) {
    return (
      <div className="space-y-6">
        {Encabezado}
        <div className={`${tarjeta} p-5 space-y-4`}>
          <p className="text-base text-[#0d2b0d]/80">Esta cuenta todavía no tiene un proceso de visa de estudiante ligado. Si crees que es un error, escríbenos y lo resolvemos.</p>
          <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener noreferrer" className={btnPrimario}>Escribir a LATAM VISA</a>
          <Link href="/mi-cuenta" className={btnSecundario}>Ir a mis solicitudes de turismo</Link>
        </div>
      </div>
    )
  }

  const [{ data: pagosRaw }, { data: docsRaw }] = await Promise.all([
    supabase.from('pagos_estudio').select('*').eq('cotizacion_id', cot.id).order('orden'),
    supabase.from('documentos_requeridos').select('*').eq('cotizacion_id', cot.id).order('orden'),
  ])
  const pagos = (pagosRaw ?? []) as PagoEstudio[]
  const docs = (docsRaw ?? []) as DocumentoEstudio[]
  const { data: archivosRaw } = docs.length
    ? await supabase.from('documentos_archivos').select('*').in('documento_id', docs.map((d) => d.id)).order('subido_at')
    : { data: [] as ArchivoDoc[] }
  const archivos = (archivosRaw ?? []) as ArchivoDoc[]

  const idxActual = Math.max(0, ETAPAS.findIndex((e) => e.id === cot.estado_proceso))
  const totalPagado = pagos.filter((p) => p.estado === 'pagado').reduce((s, p) => s + Number(p.monto), 0)
  const totalPlan = pagos.reduce((s, p) => s + Number(p.monto), 0) || Number(cot.total)
  const falta = Math.max(0, totalPlan - totalPagado)

  const docsCliente = docs.filter((d) => !d.prepara_latam)
  const docsLatam = docs.filter((d) => d.prepara_latam)
  // Grupos en el orden en que aparecen (los documentos ya vienen ordenados).
  const grupos: { nombre: string; docs: DocumentoEstudio[] }[] = []
  for (const d of docsCliente) {
    const nombreGrupo = d.grupo || 'Otros documentos'
    const g = grupos.find((x) => x.nombre === nombreGrupo)
    if (g) g.docs.push(d)
    else grupos.push({ nombre: nombreGrupo, docs: [d] })
  }
  const listos = (d: DocumentoEstudio) => d.estado === 'subido' || d.estado === 'revisado'
  const archivosDe = (id: string) => archivos.filter((a) => a.documento_id === id)
  const hechos = docsCliente.filter((d) => d.obligatorio && (d.estado === 'subido' || d.estado === 'revisado')).length
  const obligatorios = docsCliente.filter((d) => d.obligatorio).length

  return (
    <div className="space-y-9">
      {Encabezado}

      {/* 2 · Línea de tiempo */}
      <Seccion id="proceso" titulo="Tu proceso">
        <ol className={`${tarjeta} p-4 sm:p-5 space-y-1`}>
          {ETAPAS.map((e, i) => {
            const hecha = i < idxActual
            const actual = i === idxActual
            return (
              <li key={e.id} aria-current={actual ? 'step' : undefined}
                className={`flex gap-3 rounded-xl p-3 ${actual ? 'bg-[#C8FF00]' : ''}`}>
                <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold
                  ${hecha ? 'bg-[#2F4A00] text-white' : actual ? 'bg-white text-[#0d2b0d] border-2 border-[#0d2b0d]' : 'bg-[#0d2b0d]/5 text-[#0d2b0d]/50'}`}>
                  {hecha ? <Check className="h-4 w-4" /> : i + 1}
                </span>
                <div className="min-w-0">
                  <p className={`text-base ${actual ? 'font-bold' : hecha ? 'font-semibold' : 'font-semibold text-[#0d2b0d]/55'}`}>
                    {e.titulo} {actual && <span className="ml-1 text-xs font-bold uppercase tracking-wide">· Aquí vas</span>}
                  </p>
                  <p className={`text-sm ${actual ? 'text-[#0d2b0d]/85' : 'text-[#0d2b0d]/60'}`}>{e.texto}</p>
                </div>
              </li>
            )
          })}
        </ol>
      </Seccion>

      {/* 3 · Tu curso */}
      <Seccion id="curso" titulo="Tu curso">
        <div className={`${tarjeta} p-5 space-y-4`}>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
            <div><dt className="text-[#0d2b0d]/60">Colegio</dt><dd className="font-semibold text-base">{cot.colegio_nombre_completo || cot.colegio || 'Por confirmar'}{cot.colegio && cot.colegio_nombre_completo ? ` (${cot.colegio})` : ''}</dd></div>
            <div><dt className="text-[#0d2b0d]/60">Curso</dt><dd className="font-semibold text-base">{cot.curso || 'Por confirmar'}</dd></div>
            <div><dt className="text-[#0d2b0d]/60">Duración</dt><dd className="font-semibold text-base">
              {cot.semanas_enrolment ? `${cot.semanas_enrolment} semanas` : 'Por confirmar'}{cot.duracion_texto ? ` (${cot.duracion_texto})` : ''}
            </dd></div>
            <div><dt className="text-[#0d2b0d]/60">Fecha de inicio</dt><dd className="font-semibold text-base">{cot.fecha_inicio ? fechaLarga(cot.fecha_inicio) : 'Por confirmar'}</dd></div>
            {cot.vacaciones_semanas ? (
              <div><dt className="text-[#0d2b0d]/60">Vacaciones</dt><dd className="font-semibold text-base">{cot.vacaciones_semanas} semanas</dd></div>
            ) : null}
          </dl>
          {(cot.semanas_gratis || (cot.extras_gratis && cot.extras_gratis.length)) ? (
            <div className="rounded-xl bg-[#F4FBE0] border border-[#2F4A00]/20 p-4 text-sm">
              <p className="font-bold text-[#2F4A00]">Tu promoción</p>
              <ul className="mt-1 space-y-0.5 text-[#0d2b0d]/85">
                {cot.semanas_gratis ? <li>{cot.semanas_gratis} semanas de inglés gratis{cot.semanas_pagas ? ` (pagas ${cot.semanas_pagas} de ${cot.semanas_enrolment})` : ''}</li> : null}
                {(cot.extras_gratis ?? []).map((x) => <li key={x}>{x} gratis</li>)}
              </ul>
            </div>
          ) : null}
        </div>
      </Seccion>

      {/* 4 · Plan de pagos */}
      <Seccion id="pagos" titulo="Tu plan de pagos">
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {[['Total', aud(totalPlan), ''], ['Ya pagaste', aud(totalPagado), 'bg-[#C8FF00]'], ['Te falta', aud(falta), '']].map(([t, v, bg]) => (
            <div key={t} className={`${tarjeta} ${bg} p-3 sm:p-4`}>
              <p className="text-xs text-[#0d2b0d]/70">{t}</p>
              <p className="text-sm sm:text-lg font-bold break-words">{v}</p>
            </div>
          ))}
        </div>

        <ul className="space-y-3">
          {pagos.map((p) => {
            const pagado = p.estado === 'pagado'
            return (
              <li key={p.id} className={`${tarjeta} p-4 space-y-3`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#0d2b0d]/55">Cuota {p.orden}</p>
                    <p className="text-base font-semibold break-words">{p.concepto}</p>
                  </div>
                  <p className="shrink-0 text-lg font-bold">{aud(p.monto)}</p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="text-[#0d2b0d]/70">
                    {pagado
                      ? `Pagada el ${fechaCorta(p.fecha_pago)}`
                      : p.fecha_limite ? `Fecha límite: ${fechaCorta(p.fecha_limite)}` : 'Fecha por confirmar (cuando estés en Australia)'}
                  </span>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${pagado ? 'bg-[#2F4A00] text-white' : 'bg-amber-100 text-amber-900'}`}>
                    {pagado ? 'Pagado' : 'Pendiente'}
                  </span>
                </div>
                {!pagado && (
                  p.comprobante_path ? (
                    <p className="rounded-xl bg-[#F4FBE0] p-3 text-sm font-semibold text-[#2F4A00]">Recibimos tu comprobante. Lo estamos revisando.</p>
                  ) : null
                )}
                {!pagado && (p.fecha_limite || !p.por_confirmar) && (
                  <SubirArchivos destino={{ tipo: 'comprobante', id: p.id }} etiqueta={p.comprobante_path ? 'Subir otro comprobante' : 'Subir comprobante'} multiple={false} />
                )}
              </li>
            )
          })}
        </ul>

        <details className={`${tarjeta} group`}>
          <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-bold text-base">
            Cómo pagar desde Colombia
            <ChevronDown className="h-5 w-5 shrink-0 transition-transform group-open:rotate-180" />
          </summary>
          <div className="space-y-5 px-4 pb-5">
            <p className="text-sm text-[#0d2b0d]/80">Desde Colombia pagas con <strong>Global66</strong>: pagas en pesos por PSE desde tu banco y la plata nos llega en dólares australianos.</p>
            <p className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-sm text-amber-900">
              No uses Remitly: no deja enviar plata desde Colombia y te pide un estado de EE. UU. No pongas datos inventados.
            </p>
            <dl className="space-y-2">
              {DATOS_CUENTA.map((d) => (
                <div key={d.etiqueta} className="flex items-center justify-between gap-3 rounded-xl border border-[#0d2b0d]/10 px-3 py-2">
                  <div className="min-w-0">
                    <dt className="text-xs text-[#0d2b0d]/60">{d.etiqueta}</dt>
                    <dd className="text-sm font-semibold break-words">{d.valor}</dd>
                  </div>
                  {d.copiar && <Copiar valor={d.valor} etiqueta={d.etiqueta} />}
                </div>
              ))}
            </dl>
            <ol className="space-y-2 text-sm">
              {PASOS_GLOBAL66.map((paso, i) => (
                <li key={paso} className="flex gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#C8FF00] text-xs font-bold">{i + 1}</span>
                  <span className="text-[#0d2b0d]/85">{paso}</span>
                </li>
              ))}
            </ol>
          </div>
        </details>
      </Seccion>

      {/* 5 · Documentos */}
      <Seccion id="documentos" titulo="Tus documentos">
        <p className="text-sm text-[#0d2b0d]/80">
          Sube cada documento en PDF, JPG o PNG (máximo 10 MB por archivo; puedes subir varios).
          {obligatorios > 0 && <> Llevas <strong>{hechos} de {obligatorios}</strong> obligatorios.</>}
        </p>
        <div className="space-y-3">
          {grupos.map((g) => {
            const obligG = g.docs.filter((d) => d.obligatorio)
            const hechosG = g.docs.filter(listos).length
            return (
              <details key={g.nombre} open={obligG.length > 0} className={`${tarjeta} group`}>
                <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-3 px-4 py-3">
                  <span className="min-w-0">
                    <span className="block text-base font-bold break-words">{g.nombre}</span>
                    <span className="block text-xs text-[#0d2b0d]/60">{hechosG} de {g.docs.length} subidos{obligG.length ? ` · ${obligG.length} obligatorios` : ''}</span>
                  </span>
                  <ChevronDown className="h-5 w-5 shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <ul className="space-y-3 px-3 pb-3">
          {g.docs.map((d) => {
                    const b = BADGE_DOC[d.estado]
                    const arch = archivosDe(d.id)
                    return (
                      <li key={d.id} className="rounded-xl border border-[#0d2b0d]/10 bg-[#FAFAF7] p-4 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold uppercase tracking-wide text-[#0d2b0d]/55">{d.obligatorio ? 'Obligatorio' : 'Si aplica'}</p>
                            <p className="text-base font-semibold break-words">{d.nombre}</p>
                          </div>
                          <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${b.cls}`}>{b.texto}</span>
                        </div>
                        {d.descripcion && <p className="text-sm text-[#0d2b0d]/75">{d.descripcion}</p>}
                        {d.estado === 'rechazado' && d.nota_admin && (
                          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"><strong>Nota de LATAM VISA:</strong> {d.nota_admin}</p>
                        )}
                        {d.estado === 'revisado' && d.nota_admin && (
                          <p className="rounded-xl bg-[#F4FBE0] p-3 text-sm text-[#2F4A00]">{d.nota_admin}</p>
                        )}
                        {arch.length > 0 && (
                          <ul className="space-y-2">
                            {arch.map((a) => <FilaArchivo key={a.id} id={a.id} nombre={a.nombre} tamano={a.tamano_bytes} puedeQuitar={d.estado !== 'revisado'} />)}
                          </ul>
                        )}
                        {d.estado !== 'revisado' && (
                          <SubirArchivos destino={{ tipo: 'documento', id: d.id }} etiqueta={arch.length ? 'Agregar otro archivo' : 'Subir archivo'} principal={d.estado === 'pendiente' || d.estado === 'rechazado'} />
                        )}
                      </li>
                    )
                  })}
                </ul>
              </details>
            )
          })}
        </div>

        {docsLatam.length > 0 && (
          <div className="space-y-3 pt-2">
            <h3 className="text-sm font-bold uppercase tracking-wide text-[#0d2b0d]/70">Los preparamos nosotros</h3>
            <ul className="space-y-3">
              {docsLatam.map((d) => {
                const listo = d.estado === 'revisado' || archivosDe(d.id).length > 0
                return (
                  <li key={d.id} className={`${tarjeta} p-4 space-y-2`}>
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-base font-semibold break-words">{d.nombre}</p>
                      <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${listo ? 'bg-[#C8FF00] text-[#0d2b0d]' : 'bg-[#0d2b0d]/5 text-[#0d2b0d]/70'}`}>
                        {listo ? 'Listo' : 'En preparación'}
                      </span>
                    </div>
                    {d.descripcion && <p className="text-sm text-[#0d2b0d]/75">{d.descripcion}</p>}
                    {archivosDe(d.id).length > 0 && (
                      <ul className="space-y-2">
                        {archivosDe(d.id).map((a) => <FilaArchivo key={a.id} id={a.id} nombre={a.nombre} tamano={a.tamano_bytes} puedeQuitar={false} />)}
                      </ul>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </Seccion>

      {/* 6 · Solvencia */}
      {cot.solvencia_aud ? (
        <Seccion id="solvencia" titulo="Solvencia económica">
          <div className={`${tarjeta} p-5 space-y-2`}>
            <p className="text-base">Inmigración de Australia pide que demuestres que tienes el dinero para estudiar y vivir allá: aproximadamente <strong>{aud(cot.solvencia_aud)}</strong>.</p>
            <p className="text-base font-semibold text-[#2F4A00]">Ese dinero NO se paga a nadie: se demuestra ante migración con tus extractos y soportes.</p>
            <p className="text-sm text-[#0d2b0d]/75">Los extractos y soportes que subes arriba son justamente para eso. Si tienes dudas de cómo mostrarlo, escríbenos.</p>
          </div>
        </Seccion>
      ) : null}

      {/* 7 · Pie */}
      <footer className="space-y-4 border-t border-[#0d2b0d]/10 pt-6 text-center">
        <a href={`https://wa.me/${WHATSAPP_NUMERO}`} target="_blank" rel="noopener noreferrer" className={btnPrimario}>
          Escríbenos por WhatsApp · {WHATSAPP_TEXTO}
        </a>
        <p className="font-monument text-sm uppercase leading-snug text-[#2F4A00] break-words">{FRASE_ANCLA}</p>
        <p className="text-xs text-[#0d2b0d]/55">LATAM VISA · Brisbane, Australia · Tus datos se guardan cifrados y solo los ve nuestro equipo.</p>
      </footer>
    </div>
  )
}
