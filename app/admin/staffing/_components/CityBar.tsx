import { supabaseAdmin } from '@/lib/supabase/admin'
import { addDays, ymd } from '@/lib/staffing'
import { CITIES, inCity, type CityKey } from '@/lib/staffing/cities'
import { CitySwitcher } from './CitySwitcher'

// Servidor: cuenta los turnos sin cubrir de los próximos 14 días por ciudad y pinta el selector.
export async function CityBar({ city }: { city: CityKey }) {
  const hoy = new Date()
  const { data: gaps } = await supabaseAdmin
    .from('staffing_coverage')
    .select('need_id')
    .gte('shift_date', ymd(hoy))
    .lte('shift_date', ymd(addDays(hoy, 14)))
    .gt('missing', 0)

  const ids = (gaps || []).map((g: { need_id: string }) => g.need_id)
  const counts: Record<CityKey, number> = { brisbane: 0, adelaide: 0, perth: 0, all: ids.length }

  if (ids.length) {
    const { data: needs } = await supabaseAdmin
      .from('staffing_needs')
      .select('id, staffing_clients(location)')
      .in('id', ids)
    for (const n of (needs || []) as any[]) {
      const loc = n.staffing_clients?.location
      for (const c of CITIES) if (inCity(loc, c.key)) counts[c.key] += 1
    }
  }

  return <CitySwitcher current={city} counts={counts} />
}
