"use client"

import { useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Copy, ExternalLink, FileText, Link2, Loader2, Mail, MessageCircle, Plus, RefreshCw, Trash2, Upload } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import {
  BUCKET_DOCS, ETAPAS, aud, errorDeArchivo, fechaCorta, tamanoLegible,
  type EstadoDocumento, type EstadoProceso,
} from '@/lib/portal-estudio'
import {
  agregarDocumento, aplicarPlantillaDocumentos, cambiarEstadoProceso, confirmarSubidaAdmin, enviarInvitacionPorCorreo,
  invitarAlPortal, marcarPago, prepararSubidaAdmin, quitarArchivoAdmin, quitarDocumento, regenerarInvitacion, revisarDocumento,
  type Invitacion,
} from '../../_actions/portal'

export interface PagoAdmin {
  id: string; orden: number; concepto: string; monto: number; fecha_limite: string | null
  estado: 'pendiente' | 'pagado'; fecha_pago: string | null; comprobante_url: string | null; comprobante_at: string | null
}
export interface ArchivoAdmin { id: string; nombre: string; tamano_bytes: number | null; subido_por: string; url: string | null }
export interface DocAdmin {
  id: string; nombre: string; descripcion: string | null; grupo: string | null; prepara_latam: boolean; obligatorio: boolean
  estado: EstadoDocumento; nota_admin: string | null; archivos: ArchivoAdmin[]
}

const boton = 'inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#E5E5E5] bg-white px-3 py-2 text-sm font-semibold text-[#0A0A0A] transition-colors hover:border-[#2F4A00] disabled:opacity-50'
const botonPrimario = 'inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#C8FF00] px-4 py-2 text-sm font-bold text-[#0d2b0d] transition-colors hover:bg-[#b8ef00] disabled:opacity-50'
const campo = 'w-full rounded-lg border border-[#E5E5E5] bg-white px-3 py-2 text-sm text-[#0A0A0A] focus:border-[#2F4A00] focus:outline-none'

const BADGE: Record<EstadoDocumento, string> = {
  pendiente: 'bg-[#F0F0EC] text-[#55554F]', subido: 'bg-amber-100 text-amber-900',
  revisado: 'bg-[#C8FF00] text-[#0d2b0d]', rechazado: 'bg-red-100 text-red-800',
}
const ETIQUETA: Record<EstadoDocumento, string> = { pendiente: 'Pendiente', subido: 'Por revisar', revisado: 'Revisado', rechazado: 'Rechazado' }

function Caja({ titulo, children, derecha }: { titulo: string; children: React.ReactNode; derecha?: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-[#E5E5E5] bg-white p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-[PPMonumentExtended] text-sm font-bold text-[#0A0A0A]">{titulo}</h3>
        {derecha}
      </div>
      {children}
    </section>
  )
}

export function PortalAdmin({ cotizacionId, nombre, email, tieneCliente, invitacion: invInicial, estadoProceso, pagos, documentos }: {
  cotizacionId: string; nombre: string; email: string | null; tieneCliente: boolean
  invitacion: Invitacion | null; estadoProceso: EstadoProceso; pagos: PagoAdmin[]; documentos: DocAdmin[]
}) {
  const router = useRouter()
  const [pendiente, empezar] = useTransition()
  const [inv, setInv] = useState<Invitacion | null>(invInicial)
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null)
  const [correo, setCorreo] = useState(email || '')
  const [copiado, setCopiado] = useState('')

  const ejecutar = (fn: () => Promise<{ ok: boolean; error?: string }>, okTexto?: string) =>
    empezar(async () => {
      const r = await fn()
      setAviso(r.ok ? (okTexto ? { ok: true, texto: okTexto } : null) : { ok: false, texto: r.error || 'Algo falló.' })
      if (r.ok) router.refresh()
    })

  async function copiar(clave: string, texto: string) {
    try { await navigator.clipboard.writeText(texto); setCopiado(clave); setTimeout(() => setCopiado(''), 1800) }
    catch { setAviso({ ok: false, texto: 'No pudimos copiar; revisa los permisos del navegador.' }) }
  }
  const BotonCopiar = ({ clave, texto, children, icono }: { clave: string; texto: string; children: React.ReactNode; icono: React.ReactNode }) => (
    <button type="button" className={boton} onClick={() => copiar(clave, texto)}>
      {copiado === clave ? <Check className="h-4 w-4 text-[#2F4A00]" /> : icono}{copiado === clave ? 'Copiado ✓' : children}
    </button>
  )

  const invitar = () => ejecutar(async () => {
    const r = await invitarAlPortal(cotizacionId)
    if (r.ok) setInv(r.invitacion)
    return r.ok ? { ok: true } : r
  }, 'Listo: cliente creado y link generado.')
  const regenerar = () => ejecutar(async () => {
    const r = await regenerarInvitacion(cotizacionId)
    if (r.ok) setInv(r.invitacion)
    return r.ok ? { ok: true } : r
  }, 'Link nuevo generado (el anterior ya no sirve).')

  const vencida = inv ? new Date(inv.expira).getTime() < Date.now() : false
  const idxEstado = ETAPAS.findIndex((e) => e.id === estadoProceso)
  const gruposDocs: { nombre: string; docs: DocAdmin[] }[] = []
  for (const d of documentos) {
    const nombreGrupo = d.prepara_latam ? 'Los prepara LATAM VISA' : d.grupo || 'Otros documentos'
    const g = gruposDocs.find((x) => x.nombre === nombreGrupo)
    if (g) g.docs.push(d); else gruposDocs.push({ nombre: nombreGrupo, docs: [d] })
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-[PPMonumentExtended] text-lg font-bold text-[#0A0A0A]">Portal del cliente</h2>
          <p className="text-xs text-[#6B6B6B]">Lo que {nombre || 'el cliente'} ve en /portal. Aquí manejas su invitación, pagos y documentos.</p>
        </div>
        {pendiente && <Loader2 className="h-5 w-5 animate-spin text-[#2F4A00]" />}
      </div>

      {aviso && (
        <p role={aviso.ok ? 'status' : 'alert'} className={`rounded-lg border px-3 py-2 text-sm font-semibold ${aviso.ok ? 'border-[#2F4A00]/30 bg-[#F4FBE0] text-[#2F4A00]' : 'border-red-200 bg-red-50 text-red-700'}`}>{aviso.texto}</p>
      )}

      {/* Invitación */}
      <Caja titulo="Invitación" derecha={inv && (
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${inv.activado ? 'bg-[#2F4A00] text-white' : vencida ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-900'}`}>
          {inv.activado ? 'Perfil activado' : vencida ? 'Link vencido' : `Vence el ${fechaCorta(inv.expira)}`}
        </span>
      )}>
        {!inv ? (
          <div className="space-y-2">
            <p className="text-sm text-[#525252]">Crea al cliente, genera su link (dura 14 días) y deja listos sus documentos y cuotas.</p>
            <button type="button" className={botonPrimario} disabled={pendiente} onClick={invitar}><Link2 className="h-4 w-4" /> Invitar al portal</button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex gap-2">
              <input readOnly value={inv.link} onFocus={(e) => e.currentTarget.select()} className={`${campo} font-mono text-xs`} aria-label="Link de invitación" />
              <BotonCopiar clave="link" texto={inv.link} icono={<Copy className="h-4 w-4" />}>Copiar link</BotonCopiar>
            </div>
            <div className="flex flex-wrap gap-2">
              <BotonCopiar clave="wa" texto={inv.whatsapp} icono={<MessageCircle className="h-4 w-4" />}>Copiar mensaje de WhatsApp</BotonCopiar>
              <BotonCopiar clave="mail" texto={`Asunto: ${inv.correoAsunto}\n\n${inv.correoTexto}`} icono={<Mail className="h-4 w-4" />}>Copiar correo</BotonCopiar>
              <button type="button" className={boton} disabled={pendiente} onClick={regenerar}><RefreshCw className="h-4 w-4" /> {vencida || inv.activado ? 'Generar link nuevo' : 'Regenerar link'}</button>
            </div>
            {!inv.activado && (
              <div className="flex flex-wrap items-end gap-2 border-t border-[#E5E5E5] pt-3">
                <div className="min-w-[220px] flex-1">
                  <label className="mb-1 block text-xs font-semibold text-[#525252]" htmlFor="correo-inv">Enviar desde LATAM VISA por correo</label>
                  <input id="correo-inv" type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} placeholder="correo@cliente.com" className={campo} />
                </div>
                <button type="button" className={botonPrimario} disabled={pendiente || !correo.trim()}
                  onClick={() => ejecutar(() => enviarInvitacionPorCorreo(cotizacionId, correo), `Correo enviado a ${correo.trim()}.`)}>
                  <Mail className="h-4 w-4" /> Enviar correo
                </button>
              </div>
            )}
          </div>
        )}
      </Caja>

      {tieneCliente && (
        <>
          {/* Estado */}
          <Caja titulo="Etapa del proceso">
            <div className="flex flex-wrap gap-2">
              {ETAPAS.map((e, i) => (
                <button key={e.id} type="button" disabled={pendiente} onClick={() => ejecutar(() => cambiarEstadoProceso(cotizacionId, e.id))}
                  className={`min-h-[40px] rounded-lg border px-3 py-2 text-sm font-semibold transition-colors disabled:opacity-50 ${
                    i === idxEstado ? 'border-[#2F4A00] bg-[#C8FF00] text-[#0d2b0d]' : i < idxEstado ? 'border-[#2F4A00]/30 bg-[#F4FBE0] text-[#2F4A00]' : 'border-[#E5E5E5] bg-white text-[#525252] hover:border-[#2F4A00]'}`}>
                  {i + 1}. {e.titulo}
                </button>
              ))}
            </div>
          </Caja>

          {/* Pagos */}
          <Caja titulo="Cuotas">
            {pagos.length === 0 ? <p className="text-sm text-[#525252]">Esta cotización no tiene cuotas en el plan de pagos.</p> : (
              <ul className="divide-y divide-[#E5E5E5]">
                {pagos.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#0A0A0A]">Cuota {p.orden} · {aud(p.monto)}</p>
                      <p className="text-xs text-[#6B6B6B]">{p.concepto}</p>
                      <p className="text-xs text-[#6B6B6B]">{p.estado === 'pagado' ? `Pagada el ${fechaCorta(p.fecha_pago)}` : p.fecha_limite ? `Vence ${fechaCorta(p.fecha_limite)}` : 'Fecha por confirmar'}</p>
                      {p.comprobante_url && (
                        <a href={p.comprobante_url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#2F4A00] underline">
                          <ExternalLink className="h-3 w-3" /> Ver comprobante{p.comprobante_at ? ` (${fechaCorta(p.comprobante_at)})` : ''}
                        </a>
                      )}
                    </div>
                    <button type="button" disabled={pendiente}
                      onClick={() => ejecutar(() => marcarPago(cotizacionId, p.id, p.estado !== 'pagado'))}
                      className={p.estado === 'pagado' ? boton : botonPrimario}>
                      {p.estado === 'pagado' ? 'Marcar pendiente' : <><Check className="h-4 w-4" /> Marcar pagada</>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Caja>

          {/* Documentos */}
          <Caja titulo="Documentos" derecha={
            <button type="button" className={boton} disabled={pendiente}
              onClick={() => ejecutar(async () => { const r = await aplicarPlantillaDocumentos(cotizacionId); return r.ok ? { ok: true } : r }, 'Plantilla aplicada (no se pisó nada existente).')}>
              Aplicar plantilla Visa 500
            </button>
          }>
            <div className="space-y-5">
              {gruposDocs.map((g) => (
                <div key={g.nombre} className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wide text-[#6B6B6B]">
                    {g.nombre} · {g.docs.filter((d) => d.estado === 'subido' || d.estado === 'revisado').length}/{g.docs.length}
                  </h4>
                  <ul className="space-y-3">
                    {g.docs.map((d) => <FilaDocumento key={d.id} d={d} cotizacionId={cotizacionId} ocupado={pendiente} ejecutar={ejecutar} />)}
                  </ul>
                </div>
              ))}
            </div>
            <NuevoDocumento cotizacionId={cotizacionId} ocupado={pendiente} ejecutar={ejecutar} grupos={gruposDocs.filter((g) => g.nombre !== 'Los prepara LATAM VISA').map((g) => g.nombre)} />
          </Caja>
        </>
      )}
    </div>
  )
}

type Ejecutar = (fn: () => Promise<{ ok: boolean; error?: string }>, okTexto?: string) => void

function FilaDocumento({ d, cotizacionId, ocupado, ejecutar }: { d: DocAdmin; cotizacionId: string; ocupado: boolean; ejecutar: Ejecutar }) {
  const [nota, setNota] = useState(d.nota_admin || '')
  const [rechazando, setRechazando] = useState(false)
  return (
    <li className="space-y-2 rounded-xl border border-[#E5E5E5] p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#6B6B6B]">{d.prepara_latam ? 'Lo prepara LATAM VISA' : d.obligatorio ? 'Obligatorio' : 'Si aplica'}</p>
          <p className="text-sm font-semibold text-[#0A0A0A] break-words">{d.nombre}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${BADGE[d.estado]}`}>{d.prepara_latam && d.estado === 'revisado' ? 'Listo' : ETIQUETA[d.estado]}</span>
      </div>

      {d.archivos.length > 0 && (
        <ul className="space-y-1">
          {d.archivos.map((a) => (
            <li key={a.id} className="flex items-center gap-2 rounded-lg bg-[#FAFAF7] px-2 py-1.5 text-sm">
              <FileText className="h-4 w-4 shrink-0 text-[#2F4A00]" />
              {a.url ? <a href={a.url} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 truncate font-semibold text-[#0A0A0A] hover:underline">{a.nombre}</a> : <span className="min-w-0 flex-1 truncate">{a.nombre}</span>}
              <span className="shrink-0 text-xs text-[#6B6B6B]">{tamanoLegible(a.tamano_bytes)}{a.subido_por === 'admin' ? ' · LATAM' : ''}</span>
              <button type="button" aria-label={`Quitar ${a.nombre}`} disabled={ocupado}
                onClick={() => { if (window.confirm(`¿Quitar "${a.nombre}"?`)) ejecutar(() => quitarArchivoAdmin(cotizacionId, a.id)) }}
                className="h-8 w-8 shrink-0 text-[#6B6B6B] hover:text-red-700"><Trash2 className="mx-auto h-4 w-4" /></button>
            </li>
          ))}
        </ul>
      )}

      {!d.prepara_latam && d.estado !== 'pendiente' && (
        <div className="space-y-2">
          {rechazando && (
            <div className="space-y-2">
              <textarea value={nota} onChange={(e) => setNota(e.target.value)} rows={2} className={campo} placeholder="Qué hay que corregir (lo ve el cliente)" />
              <div className="flex gap-2">
                <button type="button" className={botonPrimario} disabled={ocupado} onClick={() => { ejecutar(() => revisarDocumento(cotizacionId, d.id, 'rechazado', nota), 'Documento rechazado con nota.'); setRechazando(false) }}>Enviar rechazo</button>
                <button type="button" className={boton} onClick={() => setRechazando(false)}>Cancelar</button>
              </div>
            </div>
          )}
          {!rechazando && (
            <div className="flex flex-wrap gap-2">
              <button type="button" className={botonPrimario} disabled={ocupado || d.estado === 'revisado'} onClick={() => ejecutar(() => revisarDocumento(cotizacionId, d.id, 'revisado', ''))}><Check className="h-4 w-4" /> Marcar revisado</button>
              <button type="button" className={boton} disabled={ocupado} onClick={() => setRechazando(true)}>Rechazar con nota</button>
              {d.estado === 'revisado' && <button type="button" className={boton} disabled={ocupado} onClick={() => ejecutar(() => revisarDocumento(cotizacionId, d.id, 'subido', ''))}>Reabrir</button>}
            </div>
          )}
          {d.estado === 'rechazado' && d.nota_admin && !rechazando && <p className="text-xs text-red-700">Nota enviada: {d.nota_admin}</p>}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <SubirAdmin docId={d.id} etiqueta={d.prepara_latam ? 'Subir el documento listo' : 'Subir archivo por el cliente'} />
        <button type="button" disabled={ocupado} className="ml-auto text-xs font-semibold text-[#6B6B6B] underline hover:text-red-700"
          onClick={() => { if (window.confirm(`¿Quitar "${d.nombre}" de la lista de este cliente? Se borran sus archivos.`)) ejecutar(() => quitarDocumento(cotizacionId, d.id)) }}>
          Quitar de la lista
        </button>
      </div>
    </li>
  )
}

function SubirAdmin({ docId, etiqueta }: { docId: string; etiqueta: string }) {
  const router = useRouter()
  const input = useRef<HTMLInputElement>(null)
  const [subiendo, setSubiendo] = useState(false)
  const [error, setError] = useState('')
  async function alElegir(e: React.ChangeEvent<HTMLInputElement>) {
    const archivos = Array.from(e.target.files || [])
    if (input.current) input.current.value = ''
    if (!archivos.length) return
    setError('')
    for (const f of archivos) { const m = errorDeArchivo({ name: f.name, type: f.type, size: f.size }); if (m) { setError(m); return } }
    setSubiendo(true)
    try {
      const prep = await prepararSubidaAdmin(docId, archivos.map((f) => ({ name: f.name, type: f.type, size: f.size })))
      if (!prep.ok) { setError(prep.error); return }
      const supabase = createClient()
      for (let i = 0; i < archivos.length; i++) {
        const { error: e2 } = await supabase.storage.from(BUCKET_DOCS).uploadToSignedUrl(prep.subidas[i].path, prep.subidas[i].token, archivos[i], { contentType: archivos[i].type || undefined })
        if (e2) { setError(`No se pudo subir "${archivos[i].name}".`); return }
      }
      const r = await confirmarSubidaAdmin(docId, prep.subidas.map((s, i) => ({ path: s.path, nombre: s.nombre, size: archivos[i].size })))
      if (!r.ok) setError(r.error); else router.refresh()
    } catch { setError('Algo falló al subir.') } finally { setSubiendo(false) }
  }
  return (
    <>
      <input ref={input} type="file" multiple accept=".pdf,.jpg,.jpeg,.png" onChange={alElegir} className="sr-only" />
      <button type="button" className={boton} disabled={subiendo} onClick={() => input.current?.click()}>
        {subiendo ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} {etiqueta}
      </button>
      {error && <span role="alert" className="text-xs text-red-700">{error}</span>}
    </>
  )
}

function NuevoDocumento({ cotizacionId, ocupado, ejecutar, grupos }: { cotizacionId: string; ocupado: boolean; ejecutar: Ejecutar; grupos: string[] }) {
  const [abierto, setAbierto] = useState(false)
  const [nombre, setNombre] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [preparaLatam, setPreparaLatam] = useState(false)
  const [grupo, setGrupo] = useState('')
  const [obligatorio, setObligatorio] = useState(true)
  if (!abierto) return <button type="button" className={`${boton} mt-3`} onClick={() => setAbierto(true)}><Plus className="h-4 w-4" /> Agregar documento</button>
  return (
    <div className="mt-3 space-y-2 rounded-xl border border-dashed border-[#2F4A00]/40 p-3">
      <input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Nombre del documento" className={campo} />
      <textarea value={descripcion} onChange={(e) => setDescripcion(e.target.value)} rows={2} placeholder="Qué es y para qué sirve (lo ve el cliente)" className={campo} />
      <div className="flex flex-wrap items-center gap-4 text-sm">
        <label className="inline-flex items-center gap-2"><input type="radio" checked={!preparaLatam} onChange={() => setPreparaLatam(false)} /> Lo sube el cliente</label>
        <label className="inline-flex items-center gap-2"><input type="radio" checked={preparaLatam} onChange={() => setPreparaLatam(true)} /> Lo prepara LATAM VISA</label>
        {!preparaLatam && <label className="inline-flex items-center gap-2"><input type="checkbox" checked={obligatorio} onChange={(e) => setObligatorio(e.target.checked)} /> Obligatorio</label>}
      </div>
      {!preparaLatam && (
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#525252]" htmlFor="grupo-doc">Grupo</label>
          <input id="grupo-doc" list="grupos-docs" value={grupo} onChange={(e) => setGrupo(e.target.value)} placeholder="Elige uno o escribe uno nuevo" className={campo} />
          <datalist id="grupos-docs">{grupos.map((g) => <option key={g} value={g} />)}</datalist>
        </div>
      )}
      <div className="hidden">
      </div>
      <div className="flex gap-2">
        <button type="button" className={botonPrimario} disabled={ocupado || !nombre.trim()}
          onClick={() => { ejecutar(() => agregarDocumento(cotizacionId, { nombre, descripcion, grupo, prepara_latam: preparaLatam, obligatorio }), 'Documento agregado.'); setNombre(''); setDescripcion(''); setAbierto(false) }}>Agregar</button>
        <button type="button" className={boton} onClick={() => setAbierto(false)}>Cancelar</button>
      </div>
    </div>
  )
}
