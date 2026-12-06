import type { Metadata } from 'next'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import LabHero from '@/components/lab/LabHero'
import { GuiaCard, ProximamenteCard } from '@/components/lab/GuiaCard'
import { guias } from '@/lib/lab/guias'

const TITULO = 'LATAM LAB — Guías para construir un negocio real | LATAM VISA'
const DESCRIPCION = 'Lo que construimos, explicado para que tú también lo hagas. Guías visuales y paso a paso de LATAM VISA.'

export const metadata: Metadata = {
  title: TITULO,
  description: DESCRIPCION,
  openGraph: {
    title: 'LATAM LAB',
    description: DESCRIPCION,
    url: 'https://www.latamvisatravel.com/lab',
    siteName: 'LATAM VISA',
    locale: 'es_LA',
    type: 'website',
  },
  alternates: { canonical: 'https://www.latamvisatravel.com/lab' },
}

export default function LabPage() {
  return (
    <>
      <Navbar />
      <LabHero etiqueta="GUÍAS Y CURSOS" titulo="LATAM LAB" subtitulo="Lo que construimos, explicado para que tú también lo hagas." />
      <section className="mx-auto max-w-6xl px-5 pb-28 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {guias.map((g, i) => <GuiaCard key={g.slug} guia={g} indice={i} />)}
          <ProximamenteCard indice={guias.length} />
          <ProximamenteCard indice={guias.length + 1} />
        </div>
      </section>
      <Footer />
    </>
  )
}
