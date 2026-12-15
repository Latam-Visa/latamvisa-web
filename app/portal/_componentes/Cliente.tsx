'use client'

import { useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Copy, FileText, Loader2, Trash2, Upload } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { BUCKET_DOCS, errorDeArchivo, tamanoLegible } from '@/lib/portal-estudio'
import {
  confirmarSubida, descargarArchivoPropio, prepararSubida, quitarArchivo, type Destino,
} from '../acciones'
import { btnPrimario, btnSecundario, foco } from '@/app/(portal)/_componentes/ui'

/* Botón "copiar" de un dato (datos de la cuenta). */
export function Copiar({ valor, etiqueta }: { valor: string; etiqueta: string }) {
  const [ok, setOk] = useState(false)
  async function copiar() {
    try {
      await navigator.clipboard.writeText(valor)
      setOk(true)
      setTimeout(() => setOk(false), 1800)
    } catch { /* sin permiso de portapapeles: el dato igual se ve en pantalla */ }
  }
  return (
    <button type="button" onClick={copiar} aria-label={`Copiar ${etiqueta}`}
      className={`shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-[#0d2b0d]/15 bg-white px-3 min-h-[40px] text-sm font-semibold text-[#0d2b0d] hover:border-[#0d2b0d]/40 ${foco}`}>
      {ok ? <><Check className="h-4 w-4 text-[#2F4A00]" /> Copiado</> : <><Copy className="h-4 w-4" /> Copiar</>}
    </button>
  )
}

/* Subida directa a Storage con URL firmada (los archivos no pasan por Vercel). */
export function SubirArchivos({ destino, etiqueta, multiple = true, principal = false }: {
  destino: Destino; etiqueta: string; multiple?: boolean; principal?: boolean
}) {
  const router = useRouter()
  const input = useRef<HTMLInputElement>(null)
  const [estado, setEstado] = useState<'inactivo' | 'subiendo'>('inactivo')
  const [mensaje, setMensaje] = useState<{ ok: boolean; texto: string } | null>(null)

  async function alElegir(e: React.ChangeEvent<HTMLInputElement>) {
    const archivos = Array.from(e.target.files || [])
    if (input.current) input.current.value = ''
    if (!archivos.length) return
    setMensaje(null)
    for (const f of archivos) {
      const err = errorDeArchivo({ name: f.name, type: f.type, size: f.size })
      if (err) { setMensaje({ ok: false, texto: err }); return }
    }
    setEstado('subiendo')
    try {
      const prep = await prepararSubida(destino, archivos.map((f) => ({ name: f.name, type: f.type, size: f.size })))
      if (!prep.ok) { setMensaje({ ok: false, texto: prep.mensaje }); return }
      const supabase = createClient()
      for (let i = 0; i < archivos.length; i++) {
        const s = prep.subidas[i]
        const { error } = await supabase.storage.from(BUCKET_DOCS).uploadToSignedUrl(s.path, s.token, archivos[i], { contentType: archivos[i].type || undefined })
        if (error) { setMensaje({ ok: false, texto: `No pudimos subir "${archivos[i].name}". Revisa tu conexión e intenta otra vez.` }); return }
      }
      const r = await confirmarSubida(destino, prep.subidas.map((s, i) => ({ path: s.path, nombre: s.nombre, size: archivos[i].size })))
      setMensaje({ ok: r.ok, texto: r.mensaje })
      if (r.ok) router.refresh()
    } catch {
      setMensaje({ ok: false, texto: 'Algo falló al subir. Intenta otra vez.' })
    } finally {
      setEstado('inactivo')
    }
  }

  return (
    <div className="space-y-2">
      <input ref={input} type="file" multiple={multiple} accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
        onChange={alElegir} className="sr-only" id={`f-${destino.tipo}-${destino.id}`} />
      <button type="button" disabled={estado === 'subiendo'} onClick={() => input.current?.click()}
        className={principal ? btnPrimario : btnSecundario}>
        {estado === 'subiendo' ? <><Loader2 className="h-4 w-4 animate-spin" /> Subiendo…</> : <><Upload className="h-4 w-4" /> {etiqueta}</>}
      </button>
      <p className="text-xs text-[#0d2b0d]/60">PDF, JPG o PNG · máximo 10 MB por archivo</p>
      {mensaje && (
        <p role={mensaje.ok ? 'status' : 'alert'} className={`text-sm font-semibold ${mensaje.ok ? 'text-[#2F4A00]' : 'text-red-700'}`}>{mensaje.texto}</p>
      )}
    </div>
  )
}

/* Un archivo ya subido: abrir y (si aún no se revisa) quitar. */
export function FilaArchivo({ id, nombre, tamano, puedeQuitar }: { id: string; nombre: string; tamano: number | null; puedeQuitar: boolean }) {
  const router = useRouter()
  const [pendiente, empezar] = useTransition()
  const [error, setError] = useState('')

  async function abrir() {
    const url = await descargarArchivoPropio(id)
    if (url) window.open(url, '_blank', 'noopener')
    else setError('No pudimos abrir el archivo.')
  }
  function quitar() {
    if (!window.confirm(`¿Quitar "${nombre}"?`)) return
    empezar(async () => {
      const r = await quitarArchivo(id)
      if (!r.ok) setError(r.mensaje)
      else router.refresh()
    })
  }
  return (
    <li className="flex items-center gap-2 rounded-xl bg-[#FAFAF7] border border-[#0d2b0d]/10 px-3 min-h-[48px]">
      <FileText className="h-4 w-4 shrink-0 text-[#2F4A00]" />
      <button type="button" onClick={abrir} className={`min-w-0 flex-1 text-left text-sm font-semibold text-[#0d2b0d] truncate hover:underline ${foco}`}>
        {nombre} <span className="font-normal text-[#0d2b0d]/50">· {tamanoLegible(tamano)}</span>
      </button>
      {puedeQuitar && (
        <button type="button" onClick={quitar} disabled={pendiente} aria-label={`Quitar ${nombre}`}
          className={`h-10 w-10 shrink-0 flex items-center justify-center rounded-lg text-[#0d2b0d]/50 hover:text-red-700 ${foco}`}>
          {pendiente ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
        </button>
      )}
      {error && <span role="alert" className="text-xs text-red-700">{error}</span>}
    </li>
  )
}
