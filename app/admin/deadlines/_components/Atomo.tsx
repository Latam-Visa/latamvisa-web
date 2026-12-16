'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Home, Minus, Plus } from 'lucide-react'

// Mapa conceptual "átomo": núcleo al centro, ramas gruesas que se afinan hacia
// burbujas de cristal, cada una con burbujas más pequeñas alrededor.

export interface NodoAtomo {
  id: string
  label: string
  sub?: string
  color: string
  dashed?: boolean
  insignia?: string
  hecho?: boolean
  dato?: unknown
  children?: NodoAtomo[]
}

interface Puesto {
  nodo: NodoAtomo
  x: number
  y: number
  nivel: number
  padre: Puesto | null
  lado: number
}

const RADIO = [92, 70, 52, 38]
const FUENTE = [24, 15, 15, 12]
const GROSOR = [0, 16, 8, 4]

export const cristal =
  'border border-white/70 bg-white/55 backdrop-blur-xl shadow-[0_10px_30px_rgba(13,43,13,0.10),inset_0_1px_0_rgba(255,255,255,0.9)]'
export const botonCristal =
  'inline-flex items-center justify-center gap-1.5 rounded-full border border-white/80 bg-gradient-to-b from-white/90 to-white/40 backdrop-blur text-[#0d2b0d] font-semibold text-sm px-3.5 min-h-[40px] shadow-[0_4px_14px_rgba(13,43,13,0.10),inset_0_1px_0_#fff] hover:from-white hover:to-white/60 motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F4A00]'
export const botonCristalNeon =
  'inline-flex items-center justify-center gap-1.5 rounded-full border border-[#2F4A00]/25 bg-gradient-to-b from-[#E9FF7A] to-[#C8FF00] text-[#0d2b0d] font-bold text-sm px-4 min-h-[40px] shadow-[0_6px_16px_rgba(120,160,0,0.30),inset_0_1px_0_rgba(255,255,255,0.8)] hover:from-[#F0FF9A] motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F4A00]'

function lineas(texto: string, max: number, maxLineas: number): string[] {
  const palabras = texto.split(/\s+/)
  const out: string[] = []
  let actual = ''
  for (const p of palabras) {
    if ((actual + ' ' + p).trim().length > max && actual) {
      out.push(actual)
      actual = p
    } else actual = (actual + ' ' + p).trim()
  }
  if (actual) out.push(actual)
  if (out.length > maxLineas) {
    const corte = out.slice(0, maxLineas)
    corte[maxLineas - 1] = corte[maxLineas - 1].replace(/.{0,2}$/, '') + '…'
    return corte
  }
  return out
}

function disponer(raiz: NodoAtomo): Puesto[] {
  const todos: Puesto[] = []
  const r0: Puesto = { nodo: raiz, x: 0, y: 0, nivel: 0, padre: null, lado: 1 }
  todos.push(r0)
  const n = raiz.children?.length ?? 0
  const dist1 = 270 + Math.max(0, n - 6) * 10

  const colocar = (p: Puesto) => {
    const hs = p.nodo.children ?? []
    const k = hs.length
    if (!k) return
    const sal = Math.atan2(p.y, p.x) // dirección hacia afuera
    const base = p.nivel === 1 ? 215 + Math.max(0, k - 3) * 22 : 150
    const abanico = p.nivel === 1 ? Math.min(Math.PI * 0.95, 0.5 + k * 0.5) : Math.min(Math.PI * 1.15, 0.4 + k * 0.34)
    hs.forEach((h, i) => {
      const off = k === 1 ? 0 : -abanico / 2 + (i * abanico) / (k - 1)
      const d = base + (p.nivel === 2 && k > 5 ? (i % 2) * 55 : 0)
      const hijo: Puesto = {
        nodo: h,
        x: p.x + Math.cos(sal + off) * d,
        y: p.y + Math.sin(sal + off) * d,
        nivel: p.nivel + 1,
        padre: p,
        lado: off === 0 ? (i % 2 ? 1 : -1) : Math.sign(off),
      }
      todos.push(hijo)
      colocar(hijo)
    })
  }

  raiz.children?.forEach((h, i) => {
    const ang = -Math.PI / 2 + (i * 2 * Math.PI) / n
    const p: Puesto = { nodo: h, x: Math.cos(ang) * dist1, y: Math.sin(ang) * dist1, nivel: 1, padre: r0, lado: i % 2 ? 1 : -1 }
    todos.push(p)
    colocar(p)
  })

  // Separación: las burbujas de nivel 2 y 3 se empujan si se traslapan.
  const holgura = 14
  for (let it = 0; it < 80; it++) {
    for (const a of todos) {
      if (a.nivel < 2) continue
      for (const b of todos) {
        if (a === b || (b.nivel >= 2 && b.nivel === a.nivel && b.nodo.id < a.nodo.id)) continue
        if (b.nivel > a.nivel) continue
        const dx = a.x - b.x
        const dy = a.y - b.y
        const d = Math.hypot(dx, dy) || 0.01
        const min = RADIO[a.nivel] + RADIO[b.nivel] + holgura
        if (d < min) {
          const f = (min - d) / (b.nivel >= 2 ? 2 : 1)
          a.x += (dx / d) * f
          a.y += (dy / d) * f
          if (b.nivel >= 2) {
            b.x -= (dx / d) * f
            b.y -= (dy / d) * f
          }
        }
      }
    }
  }
  return todos
}

const idColor = (c: string) => c.replace('#', '')

export function Atomo({
  raiz,
  detalle,
  etiquetaMapa,
}: {
  raiz: NodoAtomo
  detalle: (nodo: NodoAtomo, padre: NodoAtomo | null) => React.ReactNode
  etiquetaMapa: string
}) {
  const puestos = useMemo(() => disponer(raiz), [raiz])
  const [sel, setSel] = useState<string | null>(null)
  const [zoom, setZoom] = useState(1)
  const [mov, setMov] = useState({ x: 0, y: 0 })
  const [compacto, setCompacto] = useState(false)
  const [asp, setAsp] = useState(1.5)
  const escena = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)')
    const f = () => setCompacto(mq.matches)
    f()
    mq.addEventListener('change', f)
    return () => mq.removeEventListener('change', f)
  }, [])
  useEffect(() => {
    const el = escena.current
    if (!el) return
    const ro = new ResizeObserver(() => el.clientHeight && setAsp(el.clientWidth / el.clientHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Si el nodo seleccionado ya no existe (p. ej. se filtró), se limpia.
  const porId = useMemo(() => new Map(puestos.map((p) => [p.nodo.id, p])), [puestos])
  const actual = sel ? porId.get(sel) ?? null : null
  const camino = useMemo(() => {
    const s = new Set<string>()
    for (let p = actual; p; p = p.padre) s.add(p.nodo.id)
    return s
  }, [actual])

  const visible = (p: Puesto) => {
    if (p.nivel <= 1) return true
    if (p.nivel === 2) return !compacto || camino.has(p.padre!.nodo.id)
    return camino.has(p.padre!.nodo.id)
  }
  const vistos = puestos.filter(visible)

  // Caja objetivo
  const objetivo = useMemo(() => {
    const foco = actual
      ? vistos.filter((p) => p === actual || p === actual.padre || p.padre === actual || (actual.nivel === 1 && p === puestos[0]))
      : vistos
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
    for (const p of foco) {
      const r = RADIO[p.nivel] + 30
      x0 = Math.min(x0, p.x - r); x1 = Math.max(x1, p.x + r)
      y0 = Math.min(y0, p.y - r); y1 = Math.max(y1, p.y + r)
    }
    let w = x1 - x0, h = y1 - y0
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2
    if (w / h < asp) w = h * asp
    else h = w / asp
    w /= zoom
    h /= zoom
    return { x: cx + mov.x - w / 2, y: cy + mov.y - h / 2, w, h }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actual, compacto, asp, zoom, mov, puestos])

  const [vb, setVb] = useState({ x: -700, y: -600, w: 1400, h: 1200 })
  const vbRef = useRef(vb)
  vbRef.current = vb
  useEffect(() => {
    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reducido) {
      setVb(objetivo)
      return
    }
    let raf = 0
    const paso = () => {
      const v = vbRef.current
      const k = 0.16
      const n = { x: v.x + (objetivo.x - v.x) * k, y: v.y + (objetivo.y - v.y) * k, w: v.w + (objetivo.w - v.w) * k, h: v.h + (objetivo.h - v.h) * k }
      const cerca = Math.abs(n.x - objetivo.x) + Math.abs(n.y - objetivo.y) + Math.abs(n.w - objetivo.w) < 0.6
      vbRef.current = cerca ? objetivo : n
      setVb(vbRef.current)
      if (!cerca) raf = requestAnimationFrame(paso)
    }
    raf = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(raf)
  }, [objetivo])

  // Arrastrar con el mouse para mover el mapa.
  const arrastre = useRef<{ px: number; py: number; mx: number; my: number } | null>(null)
  const alBajar = (e: React.PointerEvent<SVGRectElement>) => {
    arrastre.current = { px: e.clientX, py: e.clientY, mx: mov.x, my: mov.y }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const alMover = (e: React.PointerEvent<SVGRectElement>) => {
    const a = arrastre.current
    if (!a || !escena.current) return
    const esc = vb.w / escena.current.clientWidth
    setMov({ x: a.mx - (e.clientX - a.px) * esc, y: a.my - (e.clientY - a.py) * esc })
  }

  const elegir = (p: Puesto) => {
    setMov({ x: 0, y: 0 })
    setZoom(1)
    setSel(p.nivel === 0 || sel === p.nodo.id ? null : p.nodo.id)
  }
  const reiniciar = () => {
    setSel(null); setZoom(1); setMov({ x: 0, y: 0 })
  }

  const colores = Array.from(new Set(puestos.map((p) => p.nodo.color)))

  return (
    <div className="space-y-4">
      <div
        ref={escena}
        className="relative h-[74vh] min-h-[480px] max-h-[820px] rounded-3xl overflow-hidden border border-white/80 bg-gradient-to-br from-[#F3FFC9] via-[#FAFFF0] to-[#DDF6FF] shadow-[inset_0_1px_0_#fff,0_12px_40px_rgba(13,43,13,0.10)]"
      >
        <div aria-hidden className="absolute -top-20 -left-16 w-72 h-72 rounded-full bg-[#C8FF00]/40 blur-3xl" />
        <div aria-hidden className="absolute -bottom-24 -right-10 w-80 h-80 rounded-full bg-[#7DD3FC]/40 blur-3xl" />
        <div aria-hidden className="absolute top-1/3 right-1/4 w-56 h-56 rounded-full bg-[#F9A8D4]/30 blur-3xl" />

        <svg viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} className="absolute inset-0 w-full h-full" role="group" aria-label={etiquetaMapa} style={{ touchAction: 'pan-y pinch-zoom' }}>
          <defs>
            <linearGradient id="irid" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
              <stop offset="0.35" stopColor="#F9A8D4" stopOpacity="0.7" />
              <stop offset="0.65" stopColor="#7DD3FC" stopOpacity="0.7" />
              <stop offset="1" stopColor="#FDE68A" stopOpacity="0.8" />
            </linearGradient>
            <filter id="sombra" x="-30%" y="-30%" width="160%" height="170%">
              <feDropShadow dx="0" dy="7" stdDeviation="8" floodColor="#0d2b0d" floodOpacity="0.18" />
            </filter>
            {colores.map((c) => (
              <radialGradient key={c} id={`vidrio-${idColor(c)}`} cx="35%" cy="28%" r="85%">
                <stop offset="0" stopColor="#fff" stopOpacity="0.92" />
                <stop offset="0.5" stopColor={c} stopOpacity="0.38" />
                <stop offset="1" stopColor={c} stopOpacity="0.72" />
              </radialGradient>
            ))}
            {vistos.filter((p) => p.padre).map((p) => (
              <linearGradient key={p.nodo.id} id={`rama-${p.nodo.id}`} gradientUnits="userSpaceOnUse" x1={p.padre!.x} y1={p.padre!.y} x2={p.x} y2={p.y}>
                <stop offset="0" stopColor={p.nivel === 1 ? '#2F4A00' : p.padre!.nodo.color} stopOpacity="0.95" />
                <stop offset="1" stopColor={p.nodo.color} stopOpacity="0.9" />
              </linearGradient>
            ))}
          </defs>

          <rect x={vb.x - 2000} y={vb.y - 2000} width={vb.w + 4000} height={vb.h + 4000} fill="transparent" onPointerDown={alBajar} onPointerMove={alMover} onPointerUp={() => (arrastre.current = null)} onClick={() => !arrastre.current && undefined} style={{ cursor: 'grab' }} />

          {/* Ramas */}
          {vistos.filter((p) => p.padre).map((p) => {
            const a = p.padre!
            const dx = p.x - a.x, dy = p.y - a.y
            const len = Math.hypot(dx, dy) || 1
            const curva = 0.14 * len * p.lado
            const cx = (a.x + p.x) / 2 - (dy / len) * curva
            const cy = (a.y + p.y) / 2 + (dx / len) * curva
            const enCamino = !actual || camino.has(p.nodo.id) || camino.has(a.nodo.id)
            return (
              <path
                key={p.nodo.id}
                d={`M ${a.x} ${a.y} Q ${cx} ${cy} ${p.x} ${p.y}`}
                fill="none"
                stroke={`url(#rama-${p.nodo.id})`}
                strokeWidth={GROSOR[p.nivel]}
                strokeLinecap="round"
                opacity={enCamino ? 1 : 0.3}
                pointerEvents="none"
              />
            )
          })}

          {/* Burbujas */}
          {vistos.map((p) => {
            const r = RADIO[p.nivel]
            const f = FUENTE[p.nivel]
            const activo = actual?.nodo.id === p.nodo.id
            const enCamino = !actual || camino.has(p.nodo.id) || p.padre === actual || p.padre?.nodo.id === actual?.padre?.nodo.id
            const ls = lineas(p.nodo.label, Math.max(6, Math.floor((r * 1.7) / (f * (p.nivel <= 1 ? 0.78 : 0.56)))), p.nivel === 3 ? 4 : 3)
            const lh = f * 1.15
            const y0 = -((ls.length - 1) * lh) / 2 + f * 0.34 - (p.nodo.sub && p.nivel <= 1 ? 7 : 0)
            return (
              <g
                key={p.nodo.id}
                transform={`translate(${p.x} ${p.y})`}
                role="button"
                tabIndex={0}
                aria-label={`${p.nodo.label}${p.nodo.sub ? ', ' + p.nodo.sub : ''}`}
                aria-pressed={activo}
                onClick={() => elegir(p)}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), elegir(p))}
                style={{ cursor: 'pointer', outline: 'none', opacity: enCamino ? (p.nodo.hecho ? 0.6 : 1) : 0.4 }}
                className="motion-safe:transition-opacity focus-visible:[&>circle:first-child]:stroke-[#2F4A00]"
              >
                {activo && <circle r={r + 9} fill="none" stroke="#2F4A00" strokeWidth="3" strokeDasharray={p.nodo.dashed ? '7 6' : undefined} />}
                <circle r={r + 4} fill="transparent" />
                {p.nivel > 0 && <circle r={r} fill="#fff" opacity="0.9" />}
                <circle
                  r={r}
                  fill={p.nivel === 0 ? '#fff' : `url(#vidrio-${idColor(p.nodo.color)})`}
                  stroke="url(#irid)"
                  strokeWidth={p.nivel === 0 ? 4 : 2.5}
                  strokeDasharray={p.nodo.dashed && !activo ? '6 5' : undefined}
                  filter="url(#sombra)"
                />
                <ellipse cx={-r * 0.3} cy={-r * 0.52} rx={r * 0.46} ry={r * 0.17} fill="#fff" opacity="0.6" transform={`rotate(-22 ${-r * 0.3} ${-r * 0.52})`} pointerEvents="none" />
                <text textAnchor="middle" fontSize={f} fontWeight={p.nivel <= 1 ? 800 : 700} fill="#0d2b0d" pointerEvents="none" className={p.nivel <= 1 ? 'font-monument' : 'font-funnel'}>
                  {ls.map((l, i) => (
                    <tspan key={i} x="0" y={y0 + i * lh}>{l}</tspan>
                  ))}
                </text>
                {p.nodo.sub && p.nivel <= 1 && (
                  <text textAnchor="middle" y={r - 14} fontSize={11} fill="#0d2b0d" opacity="0.7" pointerEvents="none" className="font-funnel">
                    {p.nodo.sub.length > 24 ? p.nodo.sub.slice(0, 23) + '…' : p.nodo.sub}
                  </text>
                )}
                {p.nodo.insignia && (
                  <g transform={`translate(${r * 0.72} ${-r * 0.72})`} pointerEvents="none">
                    <circle r="13" fill="#C8FF00" stroke="#2F4A00" strokeWidth="1.5" />
                    <text textAnchor="middle" y="4.5" fontSize="12" fontWeight="800" fill="#0d2b0d">{p.nodo.insignia}</text>
                  </g>
                )}
                {p.nodo.hecho && (
                  <text textAnchor="middle" y={-r - 6} fontSize="14" fill="#2F4A00" pointerEvents="none">✓</text>
                )}
              </g>
            )
          })}
        </svg>

        <div className="absolute bottom-3 right-3 flex flex-col gap-2">
          <button type="button" aria-label="Acercar" onClick={() => setZoom((z) => Math.min(3, z * 1.3))} className={`${botonCristal} !px-0 w-10`}><Plus className="w-4 h-4" /></button>
          <button type="button" aria-label="Alejar" onClick={() => setZoom((z) => Math.max(0.5, z / 1.3))} className={`${botonCristal} !px-0 w-10`}><Minus className="w-4 h-4" /></button>
          <button type="button" aria-label="Ver todo el mapa" onClick={reiniciar} className={`${botonCristal} !px-0 w-10`}><Home className="w-4 h-4" /></button>
        </div>
        {!actual && (
          <p className="absolute bottom-3 left-4 right-16 text-xs text-[#0d2b0d]/65 pointer-events-none">
            {compacto ? 'Toca una burbuja para abrirla.' : 'Toca una burbuja para acercarte; arrastra para moverte.'}
          </p>
        )}
      </div>

      {actual && (
        <section aria-live="polite" className={`${cristal} rounded-2xl p-4`}>
          <div className="flex items-start justify-between gap-3 mb-2">
            <p className="font-monument text-sm uppercase tracking-wide">{actual.nodo.label}</p>
            <button type="button" onClick={() => setSel(actual.padre && actual.padre.nivel > 0 ? actual.padre.nodo.id : null)} className={botonCristal}>
              {actual.padre && actual.padre.nivel > 0 ? 'Subir' : 'Cerrar'}
            </button>
          </div>
          {detalle(actual.nodo, actual.padre && actual.padre.nivel > 0 ? actual.padre.nodo : null)}
        </section>
      )}
    </div>
  )
}
