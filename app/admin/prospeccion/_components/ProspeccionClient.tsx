"use client"

import { useMemo, useState, useTransition } from 'react'
import { Download } from 'lucide-react'
import {
  EMAIL_BADGE, PIPELINE_STAGES, PRIORITY_DOT, SEGMENTS, SEGMENT_LABEL, STAGES, STAGE_LABEL,
  type Activity, type Prospect, type Stage,
} from '@/lib/sales'
import { updateProspect } from '../../sales/_actions/actions'
import { ProspectDrawer } from '../../sales/_components/ProspectDrawer'
import type { Run } from '../../sales/_components/SalesClient'

export type ResumenFila = { segment: string; stage: string; total: number }

const input = 'rounded-lg border border-[#E8E8E3] bg-white px-2 py-1.5 text-xs text-[#0d2b0d]'
const TIENDA = 'Visita en tienda'
const HEAD_OFFICE = 'Apollo - Head Office'
const FUENTES = [TIENDA, HEAD_OFFICE, 'Apollo']

// Orden: prioridad y luego próxima fecha (sin fecha al final).
const porPrioridad = (a: Prospect, b: Prospect) =>
  a.priority - b.priority ||
  (a.next_step_date || '9999').localeCompare(b.next_step_date || '9999') ||
  (a.company || '').localeCompare(b.company || '')

const csvCelda = (v: unknown) => {
  const s = v == null ? '' : String(v)
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function ProspeccionClient({ prospects, activities, resumen, today }: {
  prospects: Prospect[]; activities: Activity[]; resumen: ResumenFila[]; today: string
}) {
  const [vista, setVista] = useState<'lista' | 'marca'>('lista')
  const [f, setF] = useState({ segment: 'luxury_retail', company: '', source: '', stage: '', priority: '', city: '' })
  const [openId, setOpenId] = useState<string | null>(null)
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null)
  const [pending, start] = useTransition()

  const run: Run = (fn) => {
    setNotice(null)
    start(async () => {
      try {
        const r = await fn()
        if (!r.success) setNotice({ ok: false, text: r.error || 'Algo salió mal.' })
        else if (r.message) setNotice({ ok: true, text: r.message })
      } catch {
        setNotice({ ok: false, text: 'No se pudo guardar. Revisa tu conexión.' })
      }
    })
  }

  const delSegmento = prospects.filter((p) => !f.segment || p.segment === f.segment)
  const opciones = (get: (p: Prospect) => string | null) =>
    Array.from(new Set(delSegmento.map(get).filter(Boolean) as string[])).sort((a, b) => a.localeCompare(b))
  const empresas = opciones((p) => p.company)
  const ciudades = opciones((p) => p.city)

  const rows = useMemo(
    () =>
      prospects
        .filter((p) =>
          (!f.segment || p.segment === f.segment) &&
          (!f.company || p.company === f.company) &&
          (!f.source || p.source === f.source) &&
          (f.stage ? p.stage === f.stage : p.stage !== 'do_not_contact') &&
          (!f.priority || String(p.priority) === f.priority) &&
          (!f.city || p.city === f.city))
        .sort(porPrioridad),
    [prospects, f],
  )

  // Tarjetas de etapa: salen de sales_pipeline_summary, por segmento.
  const conteo = (stage: string) =>
    resumen.filter((r) => r.stage === stage && (!f.segment || r.segment === f.segment)).reduce((s, r) => s + Number(r.total), 0)

  const porMarca = useMemo(() => {
    const m = new Map<string, Prospect[]>()
    for (const p of rows) {
      const k = p.company || '(sin empresa)'
      m.set(k, [...(m.get(k) || []), p])
    }
    return Array.from(m.entries()).sort((a, b) => a[0].localeCompare(b[0]))
  }, [rows])

  const exportar = () => {
    const cols: [string, (p: Prospect) => unknown][] = [
      ['empresa', (p) => p.company], ['nombre', (p) => p.full_name], ['cargo', (p) => p.job_title],
      ['ciudad', (p) => p.city], ['email', (p) => p.email], ['email_status', (p) => p.email_status],
      ['source', (p) => p.source], ['stage', (p) => p.stage], ['priority', (p) => p.priority],
      ['next_step', (p) => p.next_step], ['next_step_date', (p) => p.next_step_date], ['notes', (p) => p.notes],
    ]
    const csv = [cols.map(([h]) => h).join(','), ...rows.map((p) => cols.map(([, g]) => csvCelda(g(p))).join(','))].join('\r\n')
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `prospeccion-${today}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLSelectElement>) => setF((o) => ({ ...o, [k]: e.target.value }))
  const filtro = (k: keyof typeof f, label: string, opts: [string, string][]) => (
    <select aria-label={label} value={f[k]} onChange={set(k)} className={input}>
      <option value="">{label}: todos</option>
      {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  )

  const texto = (p: Prospect, key: 'email' | 'next_step' | 'notes', w: string) => (
    <input key={`${key}-${p[key] ?? ''}`} type="text" defaultValue={p[key] ?? ''} aria-label={`${key} de ${p.full_name}`}
      className={`${input} ${w}`}
      onBlur={(e) => { if (e.target.value !== (p[key] ?? '')) run(() => updateProspect(p.id, { [key]: e.target.value })) }}
      onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }} />
  )

  const fila = (p: Prospect, mostrarEmpresa = true) => (
    <tr key={p.id} className="border-t border-[#EFEFEA] align-top">
      {mostrarEmpresa && <td className="p-2 text-xs font-semibold">{p.company}</td>}
      <td className="p-2 text-xs">
        <button onClick={() => setOpenId(p.id)} className="text-left font-medium underline-offset-2 hover:underline">{p.full_name}</button>
      </td>
      <td className="p-2 text-xs text-[#55554F]">{p.job_title}</td>
      <td className="p-2 text-xs">{p.city}</td>
      <td className="p-2">
        <div className="flex items-center gap-1.5">
          {texto(p, 'email', 'w-48')}
          <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${EMAIL_BADGE[p.email_status].cls}`}>{EMAIL_BADGE[p.email_status].label}</span>
        </div>
      </td>
      <td className="p-2 text-xs text-[#55554F]">{p.source}</td>
      <td className="p-2">
        <select aria-label={`stage de ${p.full_name}`} value={p.stage} className={input}
          onChange={(e) => run(() => updateProspect(p.id, { stage: e.target.value }))}>
          {STAGES.map((s) => <option key={s} value={s}>{STAGE_LABEL[s]}</option>)}
        </select>
      </td>
      <td className="p-2">
        <div className="flex items-center gap-1.5">
          <span className={`h-2 w-2 rounded-full ${PRIORITY_DOT[p.priority]}`} />
          <select aria-label={`priority de ${p.full_name}`} value={p.priority} className={input}
            onChange={(e) => run(() => updateProspect(p.id, { priority: Number(e.target.value) }))}>
            {[1, 2, 3].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
      </td>
      <td className="p-2">{texto(p, 'next_step', 'w-40')}</td>
      <td className="p-2">
        <input key={`d-${p.next_step_date ?? ''}`} type="date" defaultValue={p.next_step_date ?? ''} aria-label={`fecha de ${p.full_name}`}
          className={`${input} ${p.next_step_date && p.next_step_date < today ? 'border-red-300 text-red-700' : ''}`}
          onBlur={(e) => { if (e.target.value !== (p.next_step_date ?? '')) run(() => updateProspect(p.id, { next_step_date: e.target.value })) }} />
      </td>
      <td className="p-2">{texto(p, 'notes', 'w-44')}</td>
    </tr>
  )

  const encabezado = (conEmpresa: boolean) => (
    <thead className="text-left text-[10px] font-bold uppercase tracking-wider text-[#8A8C8F]">
      <tr>
        {conEmpresa && <th className="p-2">Empresa</th>}
        {['Nombre', 'Cargo', 'Ciudad', 'Email', 'Source', 'Stage', 'Prior.', 'Próximo paso', 'Fecha', 'Notas'].map((h) => <th key={h} className="p-2">{h}</th>)}
      </tr>
    </thead>
  )

  const abierto = prospects.find((p) => p.id === openId)

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {PIPELINE_STAGES.map((s: Stage) => (
          <button key={s} onClick={() => setF((o) => ({ ...o, stage: o.stage === s ? '' : s }))}
            className={`rounded-xl border p-3 text-left ${f.stage === s ? 'border-[#0C0C0C] bg-white' : 'border-[#E6E6E1] bg-white/60 hover:bg-white'}`}>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#8A8C8F]">{STAGE_LABEL[s]}</p>
            <p className="mt-1 text-2xl font-semibold">{conteo(s)}</p>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {filtro('segment', 'Segmento', SEGMENTS.map((s) => [s, SEGMENT_LABEL[s]]))}
        {filtro('company', 'Empresa', empresas.map((c) => [c, c]))}
        {filtro('source', 'Source', FUENTES.map((s) => [s, s]))}
        {filtro('stage', 'Stage', STAGES.map((s) => [s, STAGE_LABEL[s]]))}
        {filtro('priority', 'Prioridad', [['1', '1'], ['2', '2'], ['3', '3']])}
        {filtro('city', 'Ciudad', ciudades.map((c) => [c, c]))}
        <div className="ml-auto flex items-center gap-2">
          <div className="flex overflow-hidden rounded-lg border border-[#E8E8E3] text-xs font-semibold">
            {(['lista', 'marca'] as const).map((v) => (
              <button key={v} onClick={() => setVista(v)} className={`px-3 py-1.5 ${vista === v ? 'bg-[#0C0C0C] text-white' : 'bg-white'}`}>
                {v === 'lista' ? 'Lista' : 'Por marca'}
              </button>
            ))}
          </div>
          <button onClick={exportar} disabled={!rows.length}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8FF00] px-3 py-1.5 text-xs font-bold text-[#0d2b0d] disabled:opacity-40">
            <Download className="h-3.5 w-3.5" /> Exportar CSV ({rows.length})
          </button>
        </div>
      </div>

      {notice && <p role="status" className={`rounded-lg px-3 py-2 text-xs ${notice.ok ? 'bg-[#DCFCE7] text-[#166534]' : 'bg-[#FEE2E2] text-[#991B1B]'}`}>{notice.text}</p>}

      {vista === 'lista' ? (
        <div className={`overflow-x-auto rounded-xl border border-[#E6E6E1] bg-white ${pending ? 'opacity-70' : ''}`}>
          <table className="w-full min-w-[1200px] border-collapse">
            {encabezado(true)}
            <tbody>{rows.map((p) => fila(p))}</tbody>
          </table>
          {!rows.length && <p className="p-6 text-center text-sm text-[#6B6B6B]">Sin prospectos con estos filtros.</p>}
        </div>
      ) : (
        <div className={`space-y-4 ${pending ? 'opacity-70' : ''}`}>
          {porMarca.map(([marca, ps]) => (
            <section key={marca} className="overflow-x-auto rounded-xl border border-[#E6E6E1] bg-white">
              <h2 className="px-3 pt-3 text-sm font-semibold">{marca} <span className="text-xs font-normal text-[#8A8C8F]">· {ps.length}</span></h2>
              {[['Tienda', ps.filter((p) => p.source === TIENDA)], ['Head Office', ps.filter((p) => p.source === HEAD_OFFICE)], ['Otros', ps.filter((p) => p.source !== TIENDA && p.source !== HEAD_OFFICE)]]
                .map(([titulo, lista]) => (lista as Prospect[]).length > 0 && (
                  <div key={titulo as string} className="px-1 pb-2">
                    <p className="px-2 pt-2 text-[10px] font-bold uppercase tracking-wider text-[#8A8C8F]">{titulo as string}</p>
                    <table className="w-full min-w-[1100px] border-collapse">
                      {encabezado(false)}
                      <tbody>{(lista as Prospect[]).map((p) => fila(p, false))}</tbody>
                    </table>
                  </div>
                ))}
            </section>
          ))}
          {!porMarca.length && <p className="p-6 text-center text-sm text-[#6B6B6B]">Sin prospectos con estos filtros.</p>}
        </div>
      )}

      {abierto && (
        <ProspectDrawer key={abierto.id} prospect={abierto} activities={activities.filter((a) => a.prospect_id === abierto.id)}
          pending={pending} run={run} notice={notice} onClose={() => setOpenId(null)} />
      )}
    </div>
  )
}
