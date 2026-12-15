import Link from 'next/link'
import { redirect } from 'next/navigation'
import { usuarioActual } from '@/lib/portal/supabase'
import { esTokenInvitacion, primerNombre } from '@/lib/portal-estudio'
import { clientePorToken } from '@/lib/portal-estudio/servidor'
import { FormularioActivarPortal } from '../_componentes/Formularios'
import { WHATSAPP, btnPrimario, tarjeta, titulo } from '@/app/(portal)/_componentes/ui'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

function Aviso({ encabezado, children }: { encabezado: string; children: React.ReactNode }) {
  return (
    <div className="space-y-5">
      <h1 className={`${titulo} text-xl sm:text-2xl`}>{encabezado}</h1>
      <div className={`${tarjeta} p-5 space-y-4 text-base text-[#0d2b0d]/80`}>{children}</div>
    </div>
  )
}

const Escribenos = ({ texto }: { texto: string }) => (
  <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener noreferrer" className={btnPrimario}>{texto}</a>
)

export default async function ActivarPortalPage({ searchParams }: { searchParams: { token?: string } }) {
  const token = searchParams.token || ''
  const cliente = esTokenInvitacion(token) ? await clientePorToken(token) : null

  if (!cliente) {
    return (
      <Aviso encabezado="Este link no funciona">
        <p>No encontramos una invitación con este link. Puede que esté incompleto o mal copiado.</p>
        <p>Escríbenos y te mandamos uno nuevo.</p>
        <Escribenos texto="Escribir a LATAM VISA" />
      </Aviso>
    )
  }

  if (cliente.activado_at || cliente.user_id) {
    const { user } = await usuarioActual()
    if (user && user.id === cliente.user_id) redirect('/portal')
    return (
      <Aviso encabezado="Este link ya fue usado">
        <p>Con este link ya se creó un perfil. Si fuiste tú, entra con tu correo y contraseña.</p>
        <Link href="/portal/login" className={btnPrimario}>Entrar a mi perfil</Link>
        <p className="text-sm">¿No fuiste tú? <a className="font-semibold text-[#2F4A00] underline" href={`https://wa.me/${WHATSAPP}`}>Escríbenos</a>.</p>
      </Aviso>
    )
  }

  if (new Date(cliente.invite_expira_at).getTime() < Date.now()) {
    return (
      <Aviso encabezado="Este link venció">
        <p>Los links duran 14 días por tu seguridad. Escríbenos y te mandamos uno nuevo enseguida.</p>
        <Escribenos texto="Pedir un link nuevo" />
      </Aviso>
    )
  }

  const nombre = primerNombre(cliente.nombre)
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <p className="inline-flex items-center rounded-full bg-[#C8FF00] px-3 py-1 text-xs font-bold text-[#0d2b0d]">Tu espacio en LATAM VISA</p>
        <h1 className={`${titulo} text-xl sm:text-2xl`}>{nombre ? `Hola, ${nombre}` : 'Crea tu perfil'}</h1>
        <p className="text-base text-[#0d2b0d]/80">
          Crea tu perfil para ver tu curso, tu plan de pagos y en qué etapa va tu proceso. También aquí subes tus documentos para ir adelantando.
        </p>
      </div>
      <div className={`${tarjeta} p-5`}>
        <FormularioActivarPortal token={token} correo={cliente.email || ''} />
      </div>
    </div>
  )
}
