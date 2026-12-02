import { StaffingHeader } from '../_components/StaffingHeader'
import { MisionesClient } from '../_components/MisionesClient'
import { CityBar } from '../_components/CityBar'
import { parseCity } from '@/lib/staffing/cities'

export const dynamic = 'force-dynamic'

export default function MisionesPage({ searchParams }: { searchParams: { city?: string } }) {
  const city = parseCity(searchParams.city)
  return (
    <div className="mx-auto w-full max-w-[1100px] space-y-14 pb-24">
      <StaffingHeader
        kicker="Misiones"
        title="Tareas y misiones"
        subtitle="Lo que hay que resolver ahora: contactos, correos ya redactados y avisos listos para enviar."
        switcher={<CityBar city={city} />}
      />
      <MisionesClient city={city} />
    </div>
  )
}
