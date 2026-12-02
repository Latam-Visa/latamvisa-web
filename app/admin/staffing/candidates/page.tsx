import { supabaseAdmin } from '@/lib/supabase/admin'
import type { StaffingCandidate } from '@/lib/staffing'
import { CandidatesClient } from '../_components/CandidatesClient'
import { StaffingHeader } from '../_components/StaffingHeader'
import { CityBar } from '../_components/CityBar'
import { inCity, parseCity } from '@/lib/staffing/cities'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

export default async function CandidatesPage({ searchParams }: { searchParams: { city?: string } }) {
  const city = parseCity(searchParams.city)
  const { data } = await supabaseAdmin
    .from('staffing_candidates')
    .select('*')
    .order('updated_at', { ascending: false })
    .limit(500)

  // Mientras la columna city no exista (supabase/staffing_candidates_city.sql), todos cuentan como Brisbane.
  const candidates = ((data || []) as StaffingCandidate[]).filter((c) => inCity(c.city ?? 'Brisbane', city))

  return (
    <div className="mx-auto w-full max-w-[1200px] space-y-14 pb-24">
      <StaffingHeader kicker="Reclutamiento" title="Candidatos" subtitle="Pipeline de reclutamiento, de aplicación a contratación." switcher={<CityBar city={city} />} />

      <CandidatesClient candidates={candidates} />
    </div>
  )
}
