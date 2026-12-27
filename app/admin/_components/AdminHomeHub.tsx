"use client"

import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { ClipboardList, Lightbulb, Languages, Receipt, CalendarClock, CalendarCheck2, GraduationCap, CalendarRange, Handshake, MessagesSquare, Phone, ArrowRight, type LucideIcon } from 'lucide-react'

const Antigravity = dynamic(() => import('@/components/Antigravity'), { ssr: false })

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)')
    setIsDesktop(mq.matches)
    const handler = (e: MediaQueryListEvent) => setIsDesktop(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  return isDesktop
}

interface AdminHomeHubProps {
  solicitudesCount: number
  ideasPendingCount: number
  traduccionesCount: number
  cotizacionesPendientesCount: number
  cotizacionesEstudioCount: number
  staffingGapsCount: number
  reagendamientosCount: number
  clientesWhatsappCount: number
  // Resumen de Deadlines: solo llega si el dueño desbloqueó (cookie firmada válida).
  deadlines?: { atrasadas: number; proximoHito: string | null } | null
}

interface HubCardData {
  href: string
  icon: LucideIcon
  title: string
  subtitle: string
  // Sin count no se muestra la insignia.
  count?: number
  countLabel?: string
}

export function AdminHomeHub({ solicitudesCount, ideasPendingCount, traduccionesCount, cotizacionesPendientesCount, cotizacionesEstudioCount, staffingGapsCount, reagendamientosCount, clientesWhatsappCount, deadlines }: AdminHomeHubProps) {
  const cards: HubCardData[] = [
    {
      href: '/admin/asistente',
      icon: Phone,
      title: 'Llamar a Vale',
      subtitle: 'Tu asistente de voz: te cuenta qué está pendiente y deja tareas y borradores listos',
    },
    {
      href: '/admin/solicitudes',
      icon: ClipboardList,
      title: 'Solicitudes',
      subtitle: 'Revisa y gestiona las solicitudes de visa',
      count: solicitudesCount,
      countLabel: solicitudesCount === 1 ? 'solicitud' : 'solicitudes',
    },
    {
      href: '/admin/clientes-whatsapp',
      icon: MessagesSquare,
      title: 'Clientes WhatsApp',
      subtitle: 'Clientes y prospectos de WhatsApp: en qué va cada uno y propuesta lista para enviar',
      count: clientesWhatsappCount,
      countLabel: 'por contactar',
    },
    {
      href: '/admin/reagendamientos',
      icon: CalendarCheck2,
      title: 'Reagendamientos',
      subtitle: 'Gestiona citas de visa de EE.UU. en Australia, estados y notas',
      count: reagendamientosCount,
      countLabel: reagendamientosCount === 1 ? 'activo' : 'activos',
    },
    {
      href: '/admin/ideas',
      icon: Lightbulb,
      title: 'Ideas & Tareas',
      subtitle: 'Captura ideas y organiza lo que sigue',
      count: ideasPendingCount,
      countLabel: 'pendientes',
    },
    {
      href: '/admin/traducciones',
      icon: Languages,
      title: 'Traducciones',
      subtitle: 'Traduce documentos que llegan por fuera del formulario',
      count: traduccionesCount,
      countLabel: traduccionesCount === 1 ? 'traducción' : 'traducciones',
    },
    {
      href: '/admin/cotizaciones',
      icon: Receipt,
      title: 'Cotizaciones',
      subtitle: 'Crea links de pago para clientes de convenios',
      count: cotizacionesPendientesCount,
      countLabel: 'por pagar',
    },
    {
      href: '/admin/cotizaciones-estudio',
      icon: GraduationCap,
      title: 'Cotizaciones Estudio',
      subtitle: 'Visa de estudiante (Subclass 500), hechas a mano con deals de colegios',
      count: cotizacionesEstudioCount,
      countLabel: cotizacionesEstudioCount === 1 ? 'cotización' : 'cotizaciones',
    },
    {
      href: '/admin/staffing',
      icon: CalendarRange,
      title: 'Staffing',
      subtitle: 'Calendario de turnos, cobertura por cliente y reclutamiento',
      count: staffingGapsCount,
      countLabel: staffingGapsCount === 1 ? 'gap (14 días)' : 'gaps (14 días)',
    },
    {
      href: '/admin/sales',
      icon: Handshake,
      title: 'Sales',
      subtitle: 'Prospectos de Colette & Louis y Savoy Cleaning: pipeline y reporte semanal',
    },
  ]

  // La tarjeta siempre está; el resumen solo se muestra ya desbloqueado.
  let deadlinesSubtitle = 'Planner privado · pide una segunda contraseña'
  if (deadlines) {
    const hito = deadlines.proximoHito ? `próximo hito: ${deadlines.proximoHito}` : 'sin hitos próximos'
    deadlinesSubtitle = deadlines.atrasadas > 0 ? `${deadlines.atrasadas} atrasadas · ${hito}` : hito.charAt(0).toUpperCase() + hito.slice(1)
  }
  cards.push({
    href: '/admin/deadlines',
    icon: CalendarClock,
    title: 'Deadlines',
    subtitle: deadlinesSubtitle,
  })

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
      {cards.map((card, index) => (
        <HubCard key={card.href} card={card} index={index} />
      ))}
    </div>
  )
}

function HubCard({ card, index }: { card: HubCardData; index: number }) {
  const [isHovered, setIsHovered] = useState(false)
  const isDesktop = useIsDesktop()

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.08, ease: [0.16, 1, 0.3, 1] }}
    >
      <Link
        href={card.href}
        className="group block h-full min-h-[44px]"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <motion.div
          whileHover={{ y: -6 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="relative h-full min-h-[220px] flex flex-col gap-6 bg-white rounded-[24px] border border-[#E5E5E5] p-7 sm:p-8 shadow-[0_2px_20px_-4px_rgba(0,0,0,0.05)] group-hover:shadow-[0_16px_36px_-10px_rgba(47,74,0,0.16)] group-hover:border-[#D9EFB0] transition-[box-shadow,border-color] duration-300 overflow-hidden"
        >
          {isDesktop && (
            <motion.div
              className="absolute inset-0 z-0 rounded-[24px] overflow-hidden pointer-events-none"
              initial={{ opacity: 0 }}
              animate={{ opacity: isHovered ? 0.5 : 0 }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
            >
              <Antigravity
                count={220}
                magnetRadius={6}
                ringRadius={7}
                waveSpeed={0.4}
                waveAmplitude={1}
                particleSize={1.2}
                lerpSpeed={0.06}
                color="#2F4A00"
                autoAnimate
                particleVariance={1}
                rotationSpeed={0.05}
                depthFactor={1}
                pulseSpeed={3}
                particleShape="capsule"
                fieldStrength={10}
              />
            </motion.div>
          )}

          <div className="relative z-10 w-12 h-12 rounded-2xl bg-gradient-to-br from-[#F2FBDD] to-[#E4F5C6] flex items-center justify-center shrink-0">
            <card.icon className="w-6 h-6 text-[#2F4A00]" />
          </div>

          <div className="relative z-10 flex-1">
            <h2 className="font-[PPMonumentExtended] text-xl sm:text-2xl text-[#0d2b0d] mb-2">{card.title}</h2>
            <p className="text-sm text-[#6B6B6B] font-funnel leading-relaxed">{card.subtitle}</p>
          </div>

          <div className="relative z-10 flex items-center justify-between">
            {card.count != null ? (
              <span className="inline-flex items-center gap-1.5 bg-[#C8FF00] text-[#2F4A00] text-xs font-bold px-3 py-1.5 rounded-full">
                {card.count} {card.countLabel}
              </span>
            ) : (
              <span />
            )}
            <span className="w-9 h-9 rounded-full bg-[#F5F5F0] flex items-center justify-center group-hover:bg-[#C8FF00] transition-colors">
              <ArrowRight className="w-4 h-4 text-[#0A0A0A] group-hover:translate-x-0.5 transition-transform" />
            </span>
          </div>
        </motion.div>
      </Link>
    </motion.div>
  )
}
