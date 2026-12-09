import Image from 'next/image'
import Link from 'next/link'
import { CarritoProvider } from './_components/Carrito'
import { ScrollSuave } from './_components/ScrollSuave'
import { CarritoBoton, CarritoPanel } from './_components/CarritoPanel'

export default function BandanasLayout({ children }: { children: React.ReactNode }) {
  return (
    <CarritoProvider>
      <ScrollSuave />
      <div className="min-h-screen bg-[#D3FF24] font-nosifer [font-synthesis:none] text-black">
        <header className="relative flex items-center justify-center gap-3 px-5 py-4">
          <Link href="/" aria-label="LATAM VISA, ir al inicio" className="py-3">
            <Image src="/bandanas/logo-latam.png" alt="LATAM VISA" width={600} height={90} priority className="h-[11px] w-auto sm:h-[14px]" />
          </Link>
          <span aria-hidden="true" className="h-4 w-px bg-black/70" />
          <Link href="/bandanas" aria-label="NOCTIVE, ir a las bandanas" className="py-3">
            <Image src="/bandanas/logo-noctive.png" alt="NOCTIVE" width={867} height={132} priority className="h-[10px] w-auto brightness-0 sm:h-[11px]" />
          </Link>
          <div className="absolute right-2 top-1/2 -translate-y-1/2 sm:right-6">
            <CarritoBoton />
          </div>
        </header>
        <main>{children}</main>
        <footer className="border-t border-black/15 bg-white px-5 py-8 text-center text-[12px] text-black/70">
          LATAM VISA × NOCTIVE · Envíos solo dentro de Australia ·{' '}
          <a href="mailto:future@latamvisas.com.au" className="underline">future@latamvisas.com.au</a>
        </footer>
      </div>
      <CarritoPanel />
    </CarritoProvider>
  )
}
