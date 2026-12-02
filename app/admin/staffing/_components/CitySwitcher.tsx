"use client"

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { CITIES, type CityKey } from '@/lib/staffing/cities'

const PILLS: { key: CityKey; label: string }[] = [...CITIES.map((c) => ({ key: c.key as CityKey, label: c.label })), { key: 'all', label: 'All' }]

// Selector de ciudad: un enlace por ciudad que conserva el resto de la URL (semana, vista…).
export function CitySwitcher({ current, counts }: { current: CityKey; counts: Record<CityKey, number> }) {
  const pathname = usePathname()
  const search = useSearchParams()

  const hrefFor = (key: CityKey) => {
    const p = new URLSearchParams(search.toString())
    p.set('city', key)
    return `${pathname}?${p.toString()}`
  }

  return (
    <nav aria-label="Ciudad" className="flex flex-wrap items-center gap-2">
      {PILLS.map((p) => {
        const active = p.key === current
        const n = counts[p.key] || 0
        return (
          <Link
            key={p.key}
            href={hrefFor(p.key)}
            aria-current={active ? 'page' : undefined}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-full border px-4 text-[13px] font-semibold tracking-[-0.01em] transition-colors ${
              active ? 'border-[#0C0C0C] bg-[#0C0C0C] text-white' : 'border-[#E6E6E1] bg-white text-[#6B6D70] hover:border-[#0C0C0C] hover:text-[#0C0C0C]'
            }`}
          >
            {p.label}
            <span
              title={n > 0 ? `${n} turno(s) sin cubrir en los próximos 14 días` : 'Sin turnos por cubrir en los próximos 14 días'}
              className={`inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-none ${
                n > 0 ? 'bg-[#DC2626] text-white' : active ? 'bg-white/15 text-white/70' : 'bg-[#F2F2EC] text-[#A5A7AA]'
              }`}
            >
              {n}
            </span>
          </Link>
        )
      })}
    </nav>
  )
}
