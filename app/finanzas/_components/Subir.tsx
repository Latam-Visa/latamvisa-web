'use client'

import { useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Check, ChevronDown, ChevronUp, Loader2, Trash2, Upload } from 'lucide-react'
import imageCompression from 'browser-image-compression'
import { convertirHeicAJpeg, esHeic, mensajeArchivoGrande } from '@/lib/aplicaciones/archivos-cliente'
import { todayBrisbane } from '@/lib/deadlines/dates'
import type { Extraccion } from '@/lib/finanzas/claude'
import type { DeudaPersonalDraft } from '@/lib/finanzas/radiografia'
import { confirmarSubida, crearSubida, descartarSubida, type ConfirmacionInput } from '../actions'
import { RadiografiaPanel } from './RadiografiaPanel'
import { Chips, FRECUENCIA_LABEL, btnPrimario, btnSecundario, campo, foco, tarjeta } from './ui'

const MAX = 10 * 1024 * 1024
const COMPRIMIR_DESDE = 1.5 * 1024 * 1024
const CLIENT_TIMEOUT_MS = 58_000
const TIPOS = ['image/png', 'image/jpeg', 'application/pdf']

export interface SubidaPendiente {
  id: string
  nombre: string
  estado: 'subiendo' | 'analizando' | 'listo' | 'manual' | 'error' | 'subido'
  datos?: Extraccion | null
  error?: string
}

function nombreDe(path: string) {
  return path.split('/').pop()?.replace(/^[0-9a-f-]{36}-/, '') ?? 'archivo'
}

export function Subir({ pendientes }: { pendientes: { id: string; storage_path: string; status: string; extracted: Extraccion | null }[] }) {
  const [items, setItems] = useState<SubidaPendiente[]>(
    pendientes.map((p) => ({
      id: p.id,
      nombre: nombreDe(p.storage_path),
      estado: p.status === 'extraido' && p.extracted ? 'listo' : p.status === 'manual' ? 'manual' : 'subido',
      datos: p.extracted,
    })),
  )
  const [aviso, setAviso] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const actualizar = (id: string, cambio: Partial<SubidaPendiente>) => setItems((xs) => xs.map((x) => (x.id === id ? { ...x, ...cambio } : x)))

  const quitarDeLista = async (id: string) => {
    try {
      await descartarSubida(id)
    } catch {
      // Aunque falle la red, limpiamos si ya no existe en el servidor en el próximo refresco.
    }
    setItems((xs) => xs.filter((x) => x.id !== id))
  }

  const analizar = async (id: string, forzar = false) => {
    actualizar(id, { estado: 'analizando', error: undefined })
    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS)

    try {
      const res = await fetch('/finanzas/subir/extraer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subidaId: id, forzar }),
        signal: controller.signal,
      })

      const data = await res.json().catch(() => null)
      if (!res.ok || !data?.ok) {
        const msg =
          data?.error ||
          (res.status === 504
            ? 'El documento tardó demasiado en analizarse. Si es un PDF muy largo, prueba subiendo un pantallazo del resumen o solo el último mes.'
            : 'No pudimos analizar este documento. Intenta de nuevo.')
        actualizar(id, { estado: 'error', error: msg })
        return
      }

      actualizar(id, {
        estado: data.manual ? 'manual' : 'listo',
        datos: data.datos ?? null,
      })
    } catch (err) {
      const esAbort = err instanceof Error && err.name === 'AbortError'
      actualizar(id, {
        estado: 'error',
        error: esAbort
          ? 'El análisis tardó demasiado. Si es un PDF largo o pesado, sube un pantallazo del resumen o un extracto más corto.'
          : 'Se perdió la conexión mientras analizábamos el archivo. Intenta de nuevo.',
      })
    } finally {
      window.clearTimeout(timer)
    }
  }

  const elegir = async (lista: FileList | null) => {
    setAviso('')
    try {
      for (const original of Array.from(lista || [])) {
        // Fotos de iPhone (HEIC) se pasan a JPEG antes de subir.
        let file = original
        try {
          file = esHeic(original) ? await convertirHeicAJpeg(original) : original
        } catch {
          setAviso(`No pudimos convertir «${original.name}». Toma un pantallazo y súbelo de nuevo.`)
          continue
        }
        if (!TIPOS.includes(file.type)) {
          setAviso(`«${original.name}»: sube PNG, JPG, HEIC o PDF.`)
          continue
        }
        // Comprime pantallazos grandes (>1.5 MB) para subir y analizar mucho más rápido.
        if ((file.type === 'image/png' || file.type === 'image/jpeg') && file.size > COMPRIMIR_DESDE) {
          try {
            const comprimido = await imageCompression(file, {
              maxSizeMB: 1.2,
              maxWidthOrHeight: 1800,
              useWebWorker: true,
              fileType: 'image/jpeg',
            })
            file = new File([comprimido], file.name.replace(/\.png$/i, '.jpg'), { type: 'image/jpeg' })
          } catch {
            // Si falla la compresión, sigue con la imagen original.
          }
        }
        if (file.size > MAX) {
          setAviso(mensajeArchivoGrande(file, MAX))
          continue
        }
        let r: Awaited<ReturnType<typeof crearSubida>>
        try {
          r = await crearSubida({ nombre: file.name, mime: file.type, size: file.size })
        } catch {
          setAviso('No pudimos iniciar la subida. Intenta de nuevo.')
          continue
        }
        if (!r.ok) {
          setAviso(r.error)
          continue
        }
        setItems((xs) => [{ id: r.id, nombre: file.name, estado: 'subiendo' }, ...xs])
        const put = await fetch(r.signedUrl, { method: 'PUT', body: file, headers: { 'Content-Type': file.type } }).catch(() => null)
        if (!put?.ok) {
          actualizar(r.id, { estado: 'error', error: 'No se pudo subir. Intenta de nuevo.' })
          continue
        }
        await analizar(r.id)
      }
    } finally {
      if (input.current) input.current.value = ''
    }
  }

  return (
    <div className="space-y-5">
      <label className={`${tarjeta} border-dashed border-2 border-[#2F4A00]/30 p-6 flex flex-col items-center gap-2 text-center cursor-pointer hover:border-[#2F4A00]/60 ${foco}`}>
        <Upload className="w-6 h-6 text-[#2F4A00]" />
        <span className="font-semibold">Elige pantallazos o extractos</span>
        <span className="text-xs text-[#0d2b0d]/60">PNG, JPG, HEIC o PDF · hasta 10 MB cada uno · varios a la vez</span>
        <input ref={input} type="file" multiple accept="image/png,image/jpeg,image/heic,image/heif,.heic,.heif,application/pdf" className="sr-only" onChange={(e) => elegir(e.target.files)} />
      </label>
      {aviso && <p role="alert" className="text-sm text-red-700">{aviso}</p>}

      <ul className="space-y-4">
        {items.map((it) => (
          <li key={it.id} className={`${tarjeta} p-4 space-y-3`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold break-all">{it.nombre}</p>
              {(it.estado === 'subiendo' || it.estado === 'analizando') && (
                <span className="inline-flex items-center gap-1.5 text-sm text-[#2F4A00]">
                  <Loader2 className="w-4 h-4 motion-safe:animate-spin shrink-0" />
                  {it.estado === 'subiendo' ? 'Subiendo…' : 'Analizando documento…'}
                </span>
              )}
            </div>
            {it.estado === 'analizando' && (
              <p className="text-xs text-[#0d2b0d]/60">
                Esto suele tardar entre 5 y 25 segundos (un poco más en extractos PDF largos).
              </p>
            )}
            {it.estado === 'subido' && (
              <div className="flex flex-wrap gap-2">
                <button type="button" className={btnPrimario} onClick={() => analizar(it.id)}>Analizar</button>
                <button type="button" className={btnSecundario} onClick={() => quitarDeLista(it.id)}>
                  <Trash2 className="w-4 h-4" /> Borrar
                </button>
              </div>
            )}
            {it.estado === 'error' && (
              <div className="space-y-2">
                <p role="alert" className="text-sm text-red-700">{it.error}</p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={btnSecundario} onClick={() => analizar(it.id)}>Reintentar</button>
                  <button type="button" className={btnSecundario} onClick={() => quitarDeLista(it.id)}>
                    <Trash2 className="w-4 h-4" /> Borrar
                  </button>
                </div>
              </div>
            )}
            {it.estado === 'manual' && <Manual id={it.id} onListo={() => setItems((xs) => xs.filter((x) => x.id !== it.id))} />}
            {it.estado === 'listo' && it.datos && (
              <Revision
                id={it.id}
                datos={it.datos}
                onReanalizar={() => analizar(it.id, true)}
                onListo={() => setItems((xs) => xs.filter((x) => x.id !== it.id))}
              />
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

function Manual({ id, onListo }: { id: string; onListo: () => void }) {
  const [pendiente, start] = useTransition()
  return (
    <div className="space-y-2">
      <p className="text-sm">No pudimos leer este archivo. Agrega esos datos a mano en tu plan.</p>
      <button type="button" disabled={pendiente} className={btnSecundario} onClick={() => start(async () => { await descartarSubida(id); onListo() })}>
        <Trash2 className="w-4 h-4" /> Borrar el archivo
      </button>
    </div>
  )
}

type Fila<T> = T & { incluir: boolean }

function Revision({
  id,
  datos,
  onReanalizar,
  onListo,
}: {
  id: string
  datos: Extraccion
  onReanalizar: () => void
  onListo: () => void
}) {
  const router = useRouter()
  const hoy = todayBrisbane()
  const [cuentas, setCuentas] = useState<Fila<ConfirmacionInput['cuentas'][number]>[]>(
    datos.cuentas.map((c) => ({ nombre: c.nombre, kind: 'personal', saldo: c.saldo, disponible: c.disponible, fecha: c.fecha ?? hoy, intocable: false, incluir: true })),
  )
  const [cuotas, setCuotas] = useState<Fila<ConfirmacionInput['cuotas'][number]>[]>(datos.cuotas.map((q) => ({ ...q, incluir: true })))
  const [cargos, setCargos] = useState<Fila<ConfirmacionInput['cargos'][number]>[]>(
    datos.cargos_recurrentes.map((g) => ({ ...g, categoria: 'suscripciones', incluir: true })),
  )
  const [deudasPersonales, setDeudasPersonales] = useState<DeudaPersonalDraft[]>([])
  const [mostrarDetalleEditable, setMostrarDetalleEditable] = useState(
    !datos.resumen_periodo && !datos.diagnostico,
  )
  const [error, setError] = useState('')
  const [pendiente, start] = useTransition()
  const totalItemsPlan = cuentas.filter((x) => x.incluir).length + cuotas.filter((x) => x.incluir).length + cargos.filter((x) => x.incluir).length + deudasPersonales.length

  const confirmar = (irAlPlan = false) =>
    start(async () => {
      setError('')
      const quitar = <T extends { incluir: boolean }>(xs: T[]) => xs.filter((x) => x.incluir).map(({ incluir: _, ...x }) => x)
      const r = await confirmarSubida(id, {
        cuentas: quitar(cuentas),
        cuotas: quitar(cuotas),
        cargos: quitar(cargos),
        deudas_personales: deudasPersonales,
      })
      if (r.ok) {
        onListo()
        if (irAlPlan) router.push('/finanzas/plan')
      } else {
        setError(r.error)
      }
    })

  const num = (s: string) => Number(s.replace(',', '.'))
  const Incluir = ({ v, set, label }: { v: boolean; set: (b: boolean) => void; label: string }) => (
    <label className="flex items-center gap-2 min-h-[44px] text-sm">
      <input type="checkbox" checked={v} onChange={(e) => set(e.target.checked)} className={`w-5 h-5 accent-[#2F4A00] ${foco}`} aria-label={label} /> Incluir
    </label>
  )

  return (
    <div className="space-y-5">
      <RadiografiaPanel
        datos={datos}
        deudasPersonales={deudasPersonales}
        onChangeDeudas={setDeudasPersonales}
        onReanalizarCompleto={onReanalizar}
      />

      {/* Detalle editable que entra al plan semanal */}
      {(cuentas.length > 0 || cuotas.length > 0 || cargos.length > 0) && (
        <div className="rounded-2xl border border-[#0d2b0d]/10 bg-[#FAFAF7] p-4 space-y-4">
          <button
            type="button"
            onClick={() => setMostrarDetalleEditable((v) => !v)}
            className="w-full flex items-center justify-between gap-2 text-left"
          >
            <div>
              <h3 className="font-monument text-xs uppercase text-[#0d2b0d]">
                Datos detectados para tu plan ({cuentas.length} cuentas · {cuotas.length} cuotas · {cargos.length} cobros fijos)
              </h3>
              <p className="text-xs text-[#0d2b0d]/65 mt-0.5">
                Puedes revisar o ajustar cualquier dato antes de guardarlo en tu plan semanal.
              </p>
            </div>
            {mostrarDetalleEditable ? (
              <ChevronUp className="w-4 h-4 text-[#0d2b0d]/60 shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#0d2b0d]/60 shrink-0" />
            )}
          </button>

          {mostrarDetalleEditable && (
            <div className="space-y-4 pt-2 border-t border-[#0d2b0d]/10">
              {cuentas.length > 0 && (
                <section className="space-y-2">
                  <h4 className="text-sm font-semibold">Cuentas</h4>
                  {cuentas.map((c, i) => {
                    const set = (cambio: Partial<typeof c>) => setCuentas((xs) => xs.map((x, j) => (j === i ? { ...x, ...cambio } : x)))
                    return (
                      <div key={i} className="rounded-xl bg-white border border-[#0d2b0d]/10 p-3 space-y-2">
                        <input aria-label="Nombre de la cuenta" value={c.nombre} onChange={(e) => set({ nombre: e.target.value })} className={campo} />
                        <div className="grid grid-cols-2 gap-2">
                          <label className="text-xs font-semibold">Saldo<input inputMode="decimal" value={String(c.saldo)} onChange={(e) => set({ saldo: num(e.target.value) })} className={`${campo} mt-1 tabular-nums`} /></label>
                          <label className="text-xs font-semibold">Al día<input type="date" value={c.fecha} onChange={(e) => set({ fecha: e.target.value })} className={`${campo} mt-1 tabular-nums`} /></label>
                        </div>
                        <Chips etiquetaGrupo="Tipo de cuenta" valor={c.kind} onChange={(k) => set({ kind: k })} opciones={[{ valor: 'personal', label: 'Personal' }, { valor: 'negocio', label: 'Negocio' }, { valor: 'tarjeta', label: 'Tarjeta' }, { valor: 'bnpl', label: 'BNPL' }]} />
                        <label className="flex items-center gap-2 min-h-[44px] text-sm">
                          <input type="checkbox" checked={c.intocable} onChange={(e) => set({ intocable: e.target.checked })} className={`w-5 h-5 accent-[#2F4A00] ${foco}`} /> Es plata que no quiero tocar
                        </label>
                        <Incluir v={c.incluir} set={(b) => set({ incluir: b })} label={`Incluir ${c.nombre}`} />
                      </div>
                    )
                  })}
                </section>
              )}

              {cuotas.length > 0 && (
                <section className="space-y-2">
                  <h4 className="text-sm font-semibold">Cuotas</h4>
                  {cuotas.map((q, i) => {
                    const set = (cambio: Partial<typeof q>) => setCuotas((xs) => xs.map((x, j) => (j === i ? { ...x, ...cambio } : x)))
                    return (
                      <div key={i} className="rounded-xl bg-white border border-[#0d2b0d]/10 p-3 grid grid-cols-2 gap-2">
                        <input aria-label="Acreedor" value={q.acreedor} onChange={(e) => set({ acreedor: e.target.value })} className={`${campo} col-span-2`} />
                        <input type="date" aria-label="Fecha" value={q.fecha} onChange={(e) => set({ fecha: e.target.value })} className={`${campo} tabular-nums`} />
                        <input inputMode="decimal" aria-label="Monto" value={String(q.monto)} onChange={(e) => set({ monto: num(e.target.value) })} className={`${campo} tabular-nums`} />
                        <div className="col-span-2"><Incluir v={q.incluir} set={(b) => set({ incluir: b })} label={`Incluir cuota de ${q.acreedor}`} /></div>
                      </div>
                    )
                  })}
                </section>
              )}

              {cargos.length > 0 && (
                <section className="space-y-2">
                  <h4 className="text-sm font-semibold">Cobros que se repiten</h4>
                  {cargos.map((g, i) => {
                    const set = (cambio: Partial<typeof g>) => setCargos((xs) => xs.map((x, j) => (j === i ? { ...x, ...cambio } : x)))
                    return (
                      <div key={i} className="rounded-xl bg-white border border-[#0d2b0d]/10 p-3 space-y-2">
                        <div className="grid grid-cols-2 gap-2">
                          <input aria-label="Comercio" value={g.comercio} onChange={(e) => set({ comercio: e.target.value })} className={campo} />
                          <input inputMode="decimal" aria-label="Monto" value={String(g.monto)} onChange={(e) => set({ monto: num(e.target.value) })} className={`${campo} tabular-nums`} />
                        </div>
                        <Chips etiquetaGrupo="Frecuencia" valor={g.frecuencia} onChange={(f) => set({ frecuencia: f })} opciones={(['semanal', 'quincenal', 'mensual', 'trimestral', 'anual'] as const).map((v) => ({ valor: v, label: FRECUENCIA_LABEL[v] }))} />
                        <Incluir v={g.incluir} set={(b) => set({ incluir: b })} label={`Incluir ${g.comercio}`} />
                      </div>
                    )
                  })}
                </section>
              )}
            </div>
          )}
        </div>
      )}

      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={pendiente} onClick={() => confirmar(true)} className={btnPrimario}>
          <Check className="w-4 h-4" /> {pendiente ? 'Guardando…' : `Guardar en mi plan (${totalItemsPlan}) y verlo →`}
        </button>
        <button type="button" disabled={pendiente} onClick={() => confirmar(false)} className={btnSecundario}>
          Solo guardar y seguir subiendo
        </button>
        <button type="button" disabled={pendiente} onClick={() => start(async () => { await descartarSubida(id); onListo() })} className={btnSecundario}>
          Descartar
        </button>
      </div>
      <p className="text-xs text-[#0d2b0d]/60">Al guardar o descartar, el archivo original se borra por tu privacidad.</p>
    </div>
  )
}
