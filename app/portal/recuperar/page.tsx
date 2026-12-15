import Link from 'next/link'
import { FormularioRecuperarPortal } from '../_componentes/Formularios'
import { avisoError, enlace, tarjeta, titulo } from '@/app/(portal)/_componentes/ui'

export default function RecuperarPortalPage({ searchParams }: { searchParams: { vencido?: string } }) {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className={`${titulo} text-xl sm:text-2xl`}>Recupera tu contraseña</h1>
        <p className="text-base text-[#0d2b0d]/80">Escribe tu correo y te mandamos un enlace para elegir una nueva.</p>
      </div>
      {searchParams.vencido && (
        <p role="alert" className={avisoError}>El enlace ya venció. Pide uno nuevo aquí.</p>
      )}
      <div className={`${tarjeta} p-5`}><FormularioRecuperarPortal /></div>
      <p className="text-center text-sm"><Link href="/portal/login" className={enlace}>Volver a entrar</Link></p>
    </div>
  )
}
