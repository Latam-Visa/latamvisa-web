// Clientes WhatsApp: CRM de clientes y prospectos sacados de WhatsApp Business.
// La tabla es public.clientes_whatsapp (supabase_clientes_whatsapp.sql).

export const RESULTADOS = [
  'En proceso',
  'Cita agendada',
  'Aprobada',
  'Aprobada (por etiqueta)',
  'Negada',
  'Negada (por etiqueta)',
  'Devolución',
  'Cotizado – sin pago',
  'Primer contacto / llamada',
  'Sin respuesta / Ghost',
  'Cerrado / no avanzó',
] as const

export type Resultado = (typeof RESULTADOS)[number]

export interface ClienteWhatsapp {
  id: string
  nombre: string
  telefono: string | null
  telefono_wa: string | null
  email: string | null
  servicio: string | null
  destino: string | null
  resultado: Resultado
  en_que_va: string | null
  etiqueta_whatsapp: string | null
  ultimo_mensaje: string | null
  notas: string | null
  mensaje_whatsapp: string | null
  email_asunto: string | null
  email_cuerpo: string | null
  contactado_at: string | null
  created_at: string
  updated_at: string
}

// Badge por resultado. Fondos claros: nada de fondos negros en el admin.
export const RESULTADO_CLASES: Record<Resultado, string> = {
  'En proceso': 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]',
  'Cita agendada': 'bg-[#ECFEFF] text-[#0E7490] border-[#A5F3FC]',
  Aprobada: 'bg-[#DCFCE7] text-[#166534] border-[#86EFAC]',
  'Aprobada (por etiqueta)': 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]',
  Negada: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
  'Negada (por etiqueta)': 'bg-[#FFF5F5] text-[#B91C1C] border-[#FEE2E2]',
  Devolución: 'bg-[#FFF7ED] text-[#9A3412] border-[#FED7AA]',
  'Cotizado – sin pago': 'bg-[#FEFCE8] text-[#854D0E] border-[#FDE68A]',
  'Primer contacto / llamada': 'bg-[#FAF5FF] text-[#6B21A8] border-[#E9D5FF]',
  'Sin respuesta / Ghost': 'bg-[#F5F5F0] text-[#525252] border-[#E5E5E5]',
  'Cerrado / no avanzó': 'bg-[#FAFAFA] text-[#737373] border-[#E5E5E5]',
}

export function linkWhatsApp(c: Pick<ClienteWhatsapp, 'telefono_wa' | 'mensaje_whatsapp'>): string | null {
  if (!c.telefono_wa) return null
  const texto = c.mensaje_whatsapp ? `?text=${encodeURIComponent(c.mensaje_whatsapp)}` : ''
  return `https://wa.me/${c.telefono_wa}${texto}`
}

export function linkEmail(c: Pick<ClienteWhatsapp, 'email' | 'email_asunto' | 'email_cuerpo'>): string | null {
  if (!c.email) return null
  const params = new URLSearchParams()
  if (c.email_asunto) params.set('subject', c.email_asunto)
  if (c.email_cuerpo) params.set('body', c.email_cuerpo)
  // URLSearchParams codifica los espacios como "+", que los clientes de correo no entienden.
  return `mailto:${c.email}?${params.toString().replace(/\+/g, '%20')}`
}
