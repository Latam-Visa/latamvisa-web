'use server'

import { revalidatePath } from 'next/cache'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { RESULTADOS, type Resultado } from '@/lib/clientes-whatsapp/schema'

type Cambios = Partial<{
  resultado: Resultado
  en_que_va: string | null
  notas: string | null
  mensaje_whatsapp: string | null
  email_cuerpo: string | null
}>

export async function actualizarClienteWhatsapp(id: string, cambios: Cambios) {
  if (cambios.resultado && !RESULTADOS.includes(cambios.resultado)) throw new Error('Resultado no válido')
  const { error } = await supabaseAdmin.from('clientes_whatsapp').update(cambios).eq('id', id)
  if (error) throw new Error(error.message)
  revalidatePath('/admin/clientes-whatsapp')
}

// Marca (o desmarca) que ya se le envió la propuesta.
export async function marcarContactado(id: string, contactado: boolean) {
  const contactado_at = contactado ? new Date().toISOString() : null
  const { error } = await supabaseAdmin.from('clientes_whatsapp').update({ contactado_at }).eq('id', id)
  if (error) throw new Error(error.message)
  revalidatePath('/admin/clientes-whatsapp')
  revalidatePath('/admin')
  return contactado_at
}
