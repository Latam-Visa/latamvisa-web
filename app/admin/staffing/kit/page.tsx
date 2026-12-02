import { StaffingHeader } from '../_components/StaffingHeader'
import { KitClient } from '../_components/KitClient'
import { CityBar } from '../_components/CityBar'
import { parseCity } from '@/lib/staffing/cities'

export const dynamic = 'force-dynamic'

export default function KitPage({ searchParams }: { searchParams: { city?: string } }) {
  const city = parseCity(searchParams.city)
  return (
    <div className="mx-auto w-full max-w-[1100px] space-y-14 pb-24">
      <StaffingHeader
        kicker="Kit"
        title="Kit de reclutamiento"
        subtitle="Mensaje listo para pegar en grupos de Facebook y WhatsApp, y la guía de presentación para tus candidatos."
        switcher={<CityBar city={city} />}
      />
      <KitClient />
    </div>
  )
}
