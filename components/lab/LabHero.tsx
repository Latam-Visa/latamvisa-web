import Image from 'next/image'

interface Props {
  etiqueta: string
  titulo: string
  subtitulo: string
  children?: React.ReactNode
}

// Único lugar de LATAM LAB con las ondas moradas del canal.
export default function LabHero({ etiqueta, titulo, subtitulo, children }: Props) {
  return (
    <section className="relative isolate overflow-hidden">
      <Image src="/canal/bg-canal.png" alt="" fill priority sizes="100vw" className="-z-20 object-cover object-center" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[#150B3F]/30 via-[#150B3F]/40 to-[#150B3F]" />
      <div className="mx-auto max-w-5xl px-6 pb-20 pt-40 text-center md:pb-28 md:pt-48">
        <p className="font-monument text-[11px] font-bold tracking-[0.3em] text-[#CBFD0E]">{etiqueta}</p>
        <h1 className="mx-auto mt-6 max-w-4xl font-monument text-3xl font-black leading-[1.1] text-white sm:text-5xl md:text-6xl">
          {titulo}
        </h1>
        <p className="mx-auto mt-6 max-w-2xl font-funnel text-lg leading-relaxed text-white/80 md:text-xl">{subtitulo}</p>
        {children}
      </div>
    </section>
  )
}
