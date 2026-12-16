import type { Metadata } from 'next'
import { UniversoLatamHome } from './_components/UniversoLatamHome'

export const metadata: Metadata = {
  title: 'LATINOAMÉRICA — Universo LATAM',
  description:
    'El puente entre tus raíces y el mundo. Las 12 ramas y 6 pilares del Universo LATAM para el migrante latino en Australia: visas, llegada, estudio, inglés, trabajo, emprendimiento, finanzas, comunidad y viajes.',
  openGraph: {
    title: 'LATINOAMÉRICA — Universo LATAM',
    description: 'Sacarle todo el provecho al país, demostrando de qué estamos hechos.',
    url: 'https://www.latamvisatravel.com/toto',
    siteName: 'LATAM VISA',
    images: [{ url: '/toto-la-momposina.jpg', width: 1200, height: 1200, alt: 'Totó la Momposina — Universo LATAM' }],
    locale: 'es_LA',
    type: 'website',
  },
}

export default function LandingPage() {
  return <UniversoLatamHome />
}
