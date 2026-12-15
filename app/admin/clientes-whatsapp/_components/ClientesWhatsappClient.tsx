'use client'

import { useMemo, useState, useTransition } from 'react'
import { Check, ChevronDown, Copy, Loader2, Mail, MessageCircle, Phone, Save, Search } from 'lucide-react'
import {
  RESULTADOS,
  RESULTADO_CLASES,
  linkEmail,
  linkWhatsApp,
  type ClienteWhatsapp,
  type Resultado,
} from '@/lib/clientes-whatsapp/schema'
import { actualizarClienteWhatsapp, marcarContactado } from '../_actions'

interface Props {
  initialRows: ClienteWhatsapp[]
}

type Filtro = 'todos' | Resultado

function fechaCorta(iso: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso)
  return d.toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Australia/Brisbane' })
}

export function ClientesWhatsappClient({ initialRows }: Props) {
  const [rows, setRows] = useState<ClienteWhatsapp[]>(initialRows)
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [soloPorContactar, setSoloPorContactar] = useState(false)
  const [busqueda, setBusqueda] = useState('')

  const conteos = useMemo(() => {
    const c = Object.fromEntries(RESULTADOS.map((r) => [r, 0])) as Record<Resultado, number>
    rows.forEach((r) => (c[r.resultado] = (c[r.resultado] || 0) + 1))
    return c
  }, [rows])

  const porContactar = rows.filter((r) => !r.contactado_at).length

  const visibles = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    return rows.filter((r) => {
      if (filtro !== 'todos' && r.resultado !== filtro) return false
      if (soloPorContactar && r.contactado_at) return false
      if (!q) return true
      return [r.nombre, r.telefono, r.email, r.servicio, r.destino, r.notas]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    })
  }, [rows, filtro, soloPorContactar, busqueda])

  const actualizarLocal = (id: string, cambios: Partial<ClienteWhatsapp>) =>
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...cambios } : r)))

  return (
    <div className="space-y-5">
      {/* Resumen por resultado */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setFiltro('todos')}
          className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
            filtro === 'todos' ? 'border-[#2F4A00] bg-[#C8FF00] text-[#2F4A00]' : 'border-[#E5E5E5] bg-white text-[#525252] hover:border-[#D9EFB0]'
          }`}
        >
          Todos · {rows.length}
        </button>
        {RESULTADOS.filter((r) => conteos[r] > 0).map((r) => (
          <button
            key={r}
            onClick={() => setFiltro(r)}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-shadow ${RESULTADO_CLASES[r]} ${
              filtro === r ? 'ring-2 ring-[#2F4A00] ring-offset-1' : ''
            }`}
          >
            {r} · {conteos[r]}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A3A3A3]" />
          <input
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por nombre, teléfono, correo o servicio"
            className="h-11 w-full rounded-xl border border-[#E5E5E5] bg-white pl-9 pr-3 text-sm outline-none focus:border-[#A8D900]"
          />
        </label>
        <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-[#E5E5E5] bg-white px-4 text-sm text-[#404040]">
          <input type="checkbox" checked={soloPorContactar} onChange={(e) => setSoloPorContactar(e.target.checked)} className="accent-[#2F4A00]" />
          Solo por contactar ({porContactar})
        </label>
      </div>

      <p className="text-xs text-[#6B6B6B]">{visibles.length} de {rows.length} contactos</p>

      <div className="space-y-3">
        {visibles.map((c) => (
          <ClienteCard key={c.id} cliente={c} onChange={(cambios) => actualizarLocal(c.id, cambios)} />
        ))}
        {visibles.length === 0 && (
          <div className="rounded-2xl border border-dashed border-[#E5E5E5] bg-white p-10 text-center text-sm text-[#6B6B6B]">
            No hay contactos con ese filtro.
          </div>
        )}
      </div>
    </div>
  )
}

function ClienteCard({ cliente: c, onChange }: { cliente: ClienteWhatsapp; onChange: (cambios: Partial<ClienteWhatsapp>) => void }) {
  const [abierto, setAbierto] = useState(false)
  const [mensaje, setMensaje] = useState(c.mensaje_whatsapp || '')
  const [notas, setNotas] = useState(c.notas || '')
  const [copiado, setCopiado] = useState(false)
  const [error, setError] = useState('')
  const [pendiente, startTransition] = useTransition()

  const hayCambios = mensaje !== (c.mensaje_whatsapp || '') || notas !== (c.notas || '')
  const wa = linkWhatsApp({ telefono_wa: c.telefono_wa, mensaje_whatsapp: mensaje })
  const mail = linkEmail(c)

  const correr = (fn: () => Promise<void>) =>
    startTransition(async () => {
      setError('')
      try {
        await fn()
      } catch (e) {
        setError(e instanceof Error ? e.message : 'No se pudo guardar')
      }
    })

  const cambiarResultado = (resultado: Resultado) =>
    correr(async () => {
      await actualizarClienteWhatsapp(c.id, { resultado })
      onChange({ resultado })
    })

  const guardar = () =>
    correr(async () => {
      await actualizarClienteWhatsapp(c.id, { mensaje_whatsapp: mensaje || null, notas: notas || null })
      onChange({ mensaje_whatsapp: mensaje || null, notas: notas || null })
    })

  const toggleContactado = () =>
    correr(async () => {
      const contactado_at = await marcarContactado(c.id, !c.contactado_at)
      onChange({ contactado_at })
    })

  const copiar = async () => {
    await navigator.clipboard.writeText(mensaje)
    setCopiado(true)
    setTimeout(() => setCopiado(false), 1500)
  }

  return (
    <div className={`rounded-2xl border bg-white p-4 shadow-[0_2px_12px_-6px_rgba(0,0,0,0.06)] sm:p-5 ${c.contactado_at ? 'border-[#D9EFB0]' : 'border-[#E5E5E5]'}`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[15px] font-semibold text-[#0C0C0C]">{c.nombre}</h3>
            {c.contactado_at && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F2FBDD] px-2 py-0.5 text-[11px] font-semibold text-[#2F4A00]">
                <Check className="h-3 w-3" /> Contactado {fechaCorta(c.contactado_at)}
              </span>
            )}
          </div>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-[#525252]">
            {c.telefono && (
              <span className="inline-flex items-center gap-1">
                <Phone className="h-3.5 w-3.5" /> {c.telefono}
              </span>
            )}
            {c.email && (
              <span className="inline-flex min-w-0 items-center gap-1 break-all">
                <Mail className="h-3.5 w-3.5 shrink-0" /> {c.email}
              </span>
            )}
          </div>
          {c.servicio && <p className="mt-2 text-[13px] text-[#0C0C0C]">{c.servicio}</p>}
          {c.en_que_va && <p className="mt-1 text-[13px] text-[#6B6B6B]">{c.en_que_va}</p>}
          <p className="mt-2 text-[11px] uppercase tracking-[0.08em] text-[#A3A3A3]">
            Último mensaje {fechaCorta(c.ultimo_mensaje)}
            {c.etiqueta_whatsapp ? ` · etiqueta WA: ${c.etiqueta_whatsapp}` : ''}
          </p>
        </div>

        <select
          value={c.resultado}
          disabled={pendiente}
          onChange={(e) => cambiarResultado(e.target.value as Resultado)}
          className={`h-9 shrink-0 rounded-full border px-3 text-xs font-semibold outline-none ${RESULTADO_CLASES[c.resultado]}`}
        >
          {RESULTADOS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {wa && (
          <a
            href={wa}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#C8FF00] px-4 text-xs font-bold text-[#2F4A00] hover:bg-[#A8D900]"
          >
            <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
          </a>
        )}
        {mail && (
          <a href={mail} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E5E5E5] bg-white px-4 text-xs font-semibold text-[#404040] hover:border-[#D9EFB0]">
            <Mail className="h-3.5 w-3.5" /> Correo
          </a>
        )}
        <button
          onClick={toggleContactado}
          disabled={pendiente}
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E5E5E5] bg-white px-4 text-xs font-semibold text-[#404040] hover:border-[#D9EFB0]"
        >
          {pendiente ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
          {c.contactado_at ? 'Desmarcar enviado' : 'Marcar enviado'}
        </button>
        <button
          onClick={() => setAbierto((v) => !v)}
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E5E5E5] bg-[#FAFAF7] px-4 text-xs font-semibold text-[#404040]"
        >
          Propuesta y notas <ChevronDown className={`h-3.5 w-3.5 transition-transform ${abierto ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {abierto && (
        <div className="mt-4 space-y-3 border-t border-[#F0F0EB] pt-4">
          <label className="block">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6B6B6B]">Mensaje de WhatsApp</span>
            <textarea
              value={mensaje}
              onChange={(e) => setMensaje(e.target.value)}
              rows={4}
              className="mt-1 w-full rounded-xl border border-[#E5E5E5] bg-[#FAFAF7] p-3 text-sm leading-relaxed outline-none focus:border-[#A8D900]"
            />
          </label>
          {c.email_cuerpo && (
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6B6B6B]">Correo · {c.email_asunto}</span>
              <pre className="mt-1 whitespace-pre-wrap rounded-xl border border-[#E5E5E5] bg-[#FAFAF7] p-3 font-sans text-sm leading-relaxed text-[#404040]">{c.email_cuerpo}</pre>
            </div>
          )}
          <label className="block">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6B6B6B]">Notas</span>
            <textarea
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              rows={2}
              className="mt-1 w-full rounded-xl border border-[#E5E5E5] bg-white p-3 text-sm outline-none focus:border-[#A8D900]"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={copiar}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E5E5E5] bg-white px-4 text-xs font-semibold text-[#404040]"
            >
              {copiado ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />} {copiado ? 'Copiado' : 'Copiar mensaje'}
            </button>
            <button
              onClick={guardar}
              disabled={!hayCambios || pendiente}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#C8FF00] px-4 text-xs font-bold text-[#2F4A00] disabled:opacity-40"
            >
              <Save className="h-3.5 w-3.5" /> Guardar cambios
            </button>
          </div>
        </div>
      )}

      {error && <p className="mt-2 text-xs text-[#B91C1C]">{error}</p>}
    </div>
  )
}
