import type { Metadata } from 'next'
import { LEMA } from '@/lib/bandanas/config'
import { listarBandanas } from '@/lib/bandanas/datos'
import { Abanico } from './_components/Abanico'
import { Cierre } from './_components/Cierre'
import { PistaBajar } from './_components/PistaBajar'
import { Portada } from './_components/Portada'
import { Rueda } from './_components/Rueda'
import { TitularGigante } from './_components/TitularGigante'

// Los productos nuevos aparecen en un minuto como máximo.
export const revalidate = 60

export const metadata: Metadata = {
  title: 'Bandanas — Noche Latina · LATAM VISA × NOCTIVE',
  description: LEMA,
  alternates: { canonical: 'https://www.latamvisatravel.com/bandanas' },
}

export default async function BandanasPage() {
  const productos = await listarBandanas()
  const fotos = productos.map((p) => p.images[0]).filter((x): x is string => Boolean(x))
  return (
    <>
      <Portada>
        <div id="inicio" className="-mt-5">
          {/* Del mismo ancho que los dos logos juntos (124 px en celular, 144 px en pantallas grandes), pegado debajo de ellos. */}
          <svg viewBox="0 0 144 12" aria-hidden="true" className="mx-auto block w-[124px] sm:w-[144px]">
            <text x="0" y="10" textLength="144" lengthAdjust="spacing" className="fill-[#F5F1E6] font-monument text-[10px] font-black uppercase">NOCHE LATINA</text>
          </svg>
        </div>
        <section className="overflow-hidden px-1 pb-8 pt-2 sm:px-4 sm:pb-12">
          <h1 className="sr-only">Bandanas — Noche Latina, LATAM VISA × NOCTIVE</h1>
          <Rueda lema={LEMA} />
        </section>
        <PistaBajar />
      </Portada>

      <TitularGigante fotos={fotos} />

      <section id="disenos" aria-label="Diseños" className="relative z-10 bg-[#F3F1EC] px-3 py-14 text-black sm:px-10 sm:py-20">
        <Abanico productos={productos} />
      </section>

      <Cierre />
    </>
  )
}
