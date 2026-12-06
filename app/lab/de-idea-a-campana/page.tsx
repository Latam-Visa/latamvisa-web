import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import LabHero from '@/components/lab/LabHero'
import MapaFases from '@/components/lab/MapaFases'
import ProgresoGuia from '@/components/lab/ProgresoGuia'
import LineaPasos from '@/components/lab/LineaPasos'
import ErroresYCierre from '@/components/lab/ErroresYCierre'
import { getGuia } from '@/lib/lab/guias'

const SLUG = 'de-idea-a-campana'
const guia = getGuia(SLUG)

export const metadata: Metadata = {
  title: `${guia?.titulo ?? 'Guía'} | LATAM LAB — LATAM VISA`,
  description: guia?.subtitulo,
  openGraph: {
    title: guia?.titulo,
    description: guia?.subtitulo,
    url: `https://www.latamvisatravel.com/lab/${SLUG}`,
    siteName: 'LATAM VISA',
    locale: 'es_LA',
    type: 'article',
  },
  alternates: { canonical: `https://www.latamvisatravel.com/lab/${SLUG}` },
}

export default function GuiaPage() {
  if (!guia) notFound()
  return (
    <>
      <Navbar />
      <ProgresoGuia fases={guia.fases} pasos={guia.pasos} />
      <LabHero etiqueta={`LATAM LAB · ${guia.lectura} de lectura · Nivel ${guia.nivel.toLowerCase()}`} titulo={guia.titulo} subtitulo={guia.subtitulo} />
      <div className="pb-8">
        <MapaFases fases={guia.fases} pasos={guia.pasos} />
      </div>
      <div className="pt-16">
        <LineaPasos fases={guia.fases} pasos={guia.pasos} />
      </div>
      <ErroresYCierre guia={guia} />
      <Footer />
    </>
  )
}
