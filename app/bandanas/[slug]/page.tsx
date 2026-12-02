import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { LEMA, precio } from '@/lib/bandanas/config'
import { buscarBandana } from '@/lib/bandanas/datos'
import { FICHAS } from '@/lib/bandanas/fichas'
import { Galeria } from './Galeria'
import { GaleriaVistas } from './GaleriaVistas'
import { Comprar } from './Comprar'

export const revalidate = 60

// Clases completas para que Tailwind las encuentre (no se arman con texto).
const FONDO: Record<string, string> = {
  '#0B0B0B': 'bg-[#0B0B0B]',
  '#EFECE3': 'bg-[#EFECE3]',
  '#B9B3A8': 'bg-[#B9B3A8]',
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = await buscarBandana(params.slug)
  return p ? { title: `${p.name} · Bandanas LATAM VISA`, description: p.description || LEMA } : {}
}

export default async function BandanaPage({ params }: { params: { slug: string } }) {
  const p = await buscarBandana(params.slug)
  if (!p) notFound()
  const ficha = FICHAS[p.slug]
  return (
    <div className="bg-[#F3F1EC] text-black">
      <div className="mx-auto grid max-w-[1200px] lg:grid-cols-[1.3fr_1fr] lg:gap-10 lg:px-10 lg:py-10">
        {ficha ? <GaleriaVistas images={p.images} vistas={ficha.vistas} name={p.name} /> : <Galeria images={p.images} name={p.name} />}
        <div className="bg-white px-5 py-7 lg:self-start lg:px-8">
          {ficha && <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.15em] text-black/45">{ficha.categoria}</p>}
          <h1 className="text-[20px]">{p.name}</h1>
          <p className="mt-1 text-[18px] font-bold">{precio(p.price_aud)}</p>
          <p className="mt-4 whitespace-pre-line text-[15px] leading-relaxed text-black/70">{p.description || LEMA}</p>
          <Comprar productId={p.id} price={Number(p.price_aud)} />
          {ficha && (
            <dl className="mt-6 divide-y divide-black/15 border-y border-black/15 text-[13px]">
              <div className="py-3"><dt className="font-bold uppercase tracking-[0.12em]">Envío</dt><dd className="mt-1 text-black/70">{ficha.envio}</dd></div>
              <div className="py-3"><dt className="font-bold uppercase tracking-[0.12em]">Devoluciones</dt><dd className="mt-1 text-black/70">{ficha.devoluciones}</dd></div>
            </dl>
          )}
        </div>
      </div>
      {ficha && (
        <div className="mx-auto max-w-[1200px] px-5 pb-16 pt-6 lg:px-10">
          <section aria-labelledby="paleta" className="border-t border-black/15 py-10">
            <h2 id="paleta" className="text-[12px] font-bold uppercase tracking-[0.15em]">Paleta cromática</h2>
            <ul className="mt-6 grid grid-cols-3 gap-3 sm:gap-6">
              {ficha.paleta.map((c) => (
                <li key={c.hex}>
                  <div className={`aspect-[4/3] border border-black/15 ${FONDO[c.hex] ?? ''}`} />
                  <p className="mt-3 text-[13px] font-bold sm:text-[14px]">{c.nombre}</p>
                  <p className="text-[11px] text-black/60 sm:text-[12px]">{c.hex}<span className="block sm:inline"><span className="hidden sm:inline"> · </span>{c.pantone}</span></p>
                </li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="specs" className="border-t border-black/15 py-10">
            <h2 id="specs" className="text-[12px] font-bold uppercase tracking-[0.15em]">Especificaciones y cuidado</h2>
            <dl className="mt-6 max-w-[640px] divide-y divide-black/15 border-y border-black/15 text-[14px]">
              {ficha.especificaciones.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[130px_1fr] gap-4 py-3 sm:grid-cols-[180px_1fr]"><dt className="text-black/60">{k}</dt><dd>{v}</dd></div>
              ))}
            </dl>
          </section>
        </div>
      )}
    </div>
  )
}
