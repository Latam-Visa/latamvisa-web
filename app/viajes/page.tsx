import type { Metadata } from 'next'
import { viajesDisplay, viajesScript, viajesSerif, viajesBlack } from './fonts'
import Navbar from '@/components/Navbar'
import ViajesShell from '@/components/viajes/ViajesShell'
import ReelDesintegracion from '@/components/viajes/ReelDesintegracion'
import LaIdea from '@/components/viajes/LaIdea'
import ComparativoVuelos from '@/components/viajes/ComparativoVuelos'
import DestinosEuropa from '@/components/viajes/DestinosEuropa'
import CotizaTuTrip from '@/components/viajes/CotizaTuTrip'
import CTAWhatsApp from '@/components/viajes/CTAWhatsApp'

export const metadata: Metadata = {
  title: 'Dos Vacaciones | Haz escala en Europa camino a Latam — LATAM VISA',
  description:
    'Si vuelves de Australia a Latinoamérica entre diciembre y febrero, tu vuelo puede hacer escala en Europa. Te ayudamos a planear las dos: rutas, fechas e itinerario, sin letra pequeña.',
  openGraph: {
    title: 'Dos Vacaciones — una pa’ Europa, otra pa’ Latam',
    description:
      'Haz escala en Europa camino a Latinoamérica. Planeamos rutas, fechas e itinerario contigo.',
    url: 'https://www.latamvisatravel.com/viajes',
    siteName: 'LATAM VISA',
    locale: 'es_LA',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Dos Vacaciones — una pa’ Europa, otra pa’ Latam',
    description:
      '¿Vuelves de Australia a Latinoamérica? Haz escala de unos días en Europa: te ayudamos a planear las dos vacaciones, con rutas, fechas e itinerario.',
  },
  alternates: { canonical: 'https://www.latamvisatravel.com/viajes' },
}

/* Campaña "Dos Vacaciones" (LATAM VISA x Europa).
   La página corre en su propio sistema de diseño (.viajes-root en
   globals.css) y lleva el MISMO Navbar del sitio (en su variante /viajes:
   logo LATAM Travel + links de la campaña), fijo arriba en desktop y móvil,
   para una navegación consistente con la home. */
export default function ViajesPage() {
  return (
    <main className={`viajes-root ${viajesDisplay.variable} ${viajesScript.variable} ${viajesSerif.variable} ${viajesBlack.variable}`}>
      <Navbar />
      <ViajesShell>
        <ReelDesintegracion />
        <LaIdea />
        <ComparativoVuelos />
        <DestinosEuropa />
        <CotizaTuTrip />
        <CTAWhatsApp />
      </ViajesShell>
    </main>
  )
}
