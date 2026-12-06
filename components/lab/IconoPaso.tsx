import type { IconoPaso as Nombre } from '@/lib/lab/guias'

const PATHS: Record<Nombre, React.ReactNode> = {
  oido: <><path d="M6 9a6 6 0 1 1 11 3.3c-1.2 1.4-2 2.2-2 4a3 3 0 0 1-6 0" /><path d="M10 9a2 2 0 1 1 3 1.7" /></>,
  lupa: <><circle cx="11" cy="11" r="6" /><path d="m16 16 4.5 4.5" /></>,
  mapa: <><path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z" /><path d="M9 4v13.5M15 6.5V20" /></>,
  precio: <><path d="M3 12.5V4h8.5L21 13.5 13.5 21z" /><circle cx="8" cy="8.5" r="1.3" /></>,
  documento: <><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v4h4M9 12h6M9 16h6" /></>,
  base: <><ellipse cx="12" cy="6" rx="7" ry="3" /><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" /></>,
  codigo: <><path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14" /></>,
  prueba: <><rect x="7" y="2.5" width="10" height="19" rx="2" /><path d="m9.5 12.5 2 2 3.5-4" /></>,
  mensaje: <><path d="M4 5h16v11H9l-5 4z" /><path d="M8 9.5h8M8 12.5h5" /></>,
  imagen: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="1.6" /><path d="m21 16-5-5-8 8" /></>,
  campana: <><path d="M4 10v4l10 4V6z" /><path d="M14 9a3 3 0 0 1 0 6M6.5 14.5 8 20h3l-1.2-4.5" /></>,
  grafica: <><path d="M4 20V4M4 20h16" /><path d="m7.5 15 4-4 3 3 5-6" /></>,
}

export default function IconoPaso({ nombre, className = 'h-6 w-6' }: { nombre: Nombre; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {PATHS[nombre]}
    </svg>
  )
}
