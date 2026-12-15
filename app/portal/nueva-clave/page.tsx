import { redirect } from 'next/navigation'
import { usuarioActual } from '@/lib/portal/supabase'
import { FormularioNuevaClavePortal } from '../_componentes/Formularios'
import { tarjeta, titulo } from '@/app/(portal)/_componentes/ui'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

export default async function NuevaClavePortalPage() {
  const { user } = await usuarioActual()
  if (!user) redirect('/portal/recuperar?vencido=1')
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className={`${titulo} text-xl sm:text-2xl`}>Elige tu nueva contraseña</h1>
        <p className="text-base text-[#0d2b0d]/80 break-words">Para la cuenta {user.email}.</p>
      </div>
      <div className={`${tarjeta} p-5`}><FormularioNuevaClavePortal /></div>
    </div>
  )
}
