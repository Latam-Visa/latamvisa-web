import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { LEMA, precio } from '@/lib/bandanas/config'
import { buscarBandana } from '@/lib/bandanas/datos'
import { FICHAS } from '@/lib/bandanas/fichas'
import { Galeria } from './Galeria'
import { AgregarAlCarrito } from './AgregarAlCarrito'
import { CopiarHex } from './CopiarHex'
import { PanueloInteractivo } from './PanueloInteractivo'

export const revalidate = 60

// Clases completas (Tailwind solo ve las que están escritas enteras en app/).
const FONDO: Record<string, string> = {
  '#0B0B0B': 'bg-[#0B0B0B]',
  '#EFECE3': 'bg-[#EFECE3]',
  '#B9B3A8': 'bg-[#B9B3A8]',
  '#F5F3EC': 'bg-[#F5F3EC]',
  '#11432F': 'bg-[#11432F]',
  '#F2F2DF': 'bg-[#F2F2DF]',
  '#B68C44': 'bg-[#B68C44]',
  '#9B1F23': 'bg-[#9B1F23]',
  '#B92419': 'bg-[#B92419]',
  '#F4928C': 'bg-[#F4928C]',
  '#F7F3E8': 'bg-[#F7F3E8]',
  '#F2B62D': 'bg-[#F2B62D]',
  '#42A4EB': 'bg-[#42A4EB]',
  '#F3EFA8': 'bg-[#F3EFA8]',
  '#2B7CD6': 'bg-[#2B7CD6]',
  '#E6B84C': 'bg-[#E6B84C]',
  '#F85A10': 'bg-[#F85A10]',
  '#EC4506': 'bg-[#EC4506]',
  '#B83309': 'bg-[#B83309]',
  '#6D1102': 'bg-[#6D1102]',
  '#247C90': 'bg-[#247C90]',
  '#EFE5D8': 'bg-[#EFE5D8]',
  '#5DA4B3': 'bg-[#5DA4B3]',
  '#175969': 'bg-[#175969]',
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = await buscarBandana(params.slug)
  return p ? { title: `${p.name} · Bandanas LATAM VISA`, description: p.description || LEMA } : {}
}

export default async function BandanaPage({ params }: { params: { slug: string } }) {
  const p = await buscarBandana(params.slug)
  if (!p) notFound()

  // Los pañuelos tienen su propia página (visor, zonas, paleta y ficha técnica).
  const f = FICHAS[p.slug]
  if (f && p.images.length >= 1) {
    return (
      <div className="bg-white text-[#111317]">
        <PanueloInteractivo p={p} f={f} rombo={p.images.length >= 2 ? p.images[0] : null} plana={p.images[p.images.length - 1]} />

        <section className="border-t border-[#ECEBE6] bg-white">
          <div className="mx-auto max-w-[1240px] px-5 py-14 lg:px-10 lg:py-20">
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#111317]/55">02. Paleta Cromática</p>
            <h2 className="mt-3 text-[28px] font-semibold tracking-[-0.02em] sm:text-[36px]">{f.seccion2.titulo}</h2>
            <p className="mt-3 max-w-[620px] text-[14.5px] leading-[1.7] text-[#111317]/70">
              {f.seccion2.texto}
            </p>
            <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4 lg:gap-x-6">
              {f.paleta.map((c) => (
                <li key={c.hex}>
                  <div className={`aspect-[4/3] border border-[#E6E5DF] ${FONDO[c.hex] ?? ''}`} />
                  <h3 className="mt-4 text-[15px] font-semibold">{c.nombre}</h3>
                  <p className="mt-1 text-[13px] leading-[1.6] text-[#111317]/70">{c.uso}</p>
                  <p className="mt-2 flex items-baseline gap-3 text-[12px] text-[#111317]/55">
                    <CopiarHex hex={c.hex} />
                    <span>{c.pantone}</span>
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="border-t border-[#ECEBE6] bg-[#FAF9F7]">
          <div className="mx-auto grid max-w-[1240px] gap-10 px-5 py-14 lg:grid-cols-12 lg:gap-16 lg:px-10 lg:py-20">
            <div className="lg:col-span-4">
              <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#111317]/55">03. Especificaciones</p>
              <h2 className="mt-3 text-[28px] font-semibold tracking-[-0.02em] sm:text-[36px]">{f.seccion3.titulo}</h2>
              <p className="mt-4 text-[14.5px] leading-[1.7] text-[#111317]/70">
                {f.seccion3.texto}
              </p>
              <p className="mt-8 border-t border-[#E6E5DF] pt-5 text-[13px] text-[#111317]/55">Secuencia en los 4 Lados:</p>
              <p className="mt-1 text-[18px] font-semibold leading-snug tracking-[-0.01em]">NOCTIVE · LATAM · NOCTIVE</p>
            </div>
            <dl className="divide-y divide-[#E6E5DF] border-y border-[#E6E5DF] lg:col-span-8">
              {f.especificaciones.map((e) => (
                <div key={e.clave} className="grid gap-1 py-4 sm:grid-cols-[200px_1fr] sm:gap-6">
                  <dt className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#111317]/55">{e.clave}</dt>
                  <dd>
                    <p className="text-[15px] font-semibold">{e.valor}</p>
                    <p className="mt-1 text-[13.5px] leading-[1.65] text-[#111317]/70">{e.detalle}</p>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </div>
    )
  }

  return (
    <div className="bg-[#F3F1EC] text-black">
      <div className="mx-auto grid max-w-[1200px] lg:grid-cols-[1.3fr_1fr] lg:gap-10 lg:px-10 lg:py-10">
        <Galeria images={p.images} name={p.name} />
        <div className="bg-white px-5 py-7 lg:self-start lg:px-8">
          <h1 className="text-[20px]">{p.name}</h1>
          <p className="mt-1 text-[18px] font-bold">{precio(p.price_aud)}</p>
          <p className="mt-4 whitespace-pre-line text-[15px] leading-relaxed text-black/70">{p.description || LEMA}</p>
          <AgregarAlCarrito p={p} />
        </div>
      </div>
    </div>
  )
}
