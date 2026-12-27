'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { COOKIE_DESBLOQUEO, DURACION_MS, adminAutenticado, configuracionCompleta, crearValorCookie, deadlinesDesbloqueado, passwordDelDuenoCorrecta } from '@/lib/deadlines/unlock'
import { borradoresPendientes, cerrarBorrador, type Borrador } from '@/lib/asistente/herramientas'

const RUTA = '/admin/asistente'
const BLOQUEADO = 'Se cerró tu sesión. Recarga la página y entra de nuevo.'

// Mismo candado del dueño que Deadlines: una sola contraseña abre las dos.
export async function desbloquearAsistente(_prev: { error?: string } | null, formData: FormData): Promise<{ error?: string }> {
  if (!adminAutenticado()) redirect('/admin/login')
  if (!configuracionCompleta()) return { error: 'Falta configurar ADMIN_OWNER_PASSWORD y DEADLINES_SECRET en el servidor.' }
  if (!passwordDelDuenoCorrecta(String(formData.get('password') ?? ''))) {
    await new Promise((r) => setTimeout(r, 600))
    return { error: 'Contraseña incorrecta.' }
  }
  cookies().set(COOKIE_DESBLOQUEO, crearValorCookie(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/admin',
    maxAge: DURACION_MS / 1000,
  })
  redirect(RUTA)
}

export async function traerBorradores(): Promise<Borrador[]> {
  if (!deadlinesDesbloqueado()) throw new Error(BLOQUEADO)
  return borradoresPendientes()
}

export async function resolverBorrador(id: string, estado: 'abierto' | 'descartado'): Promise<void> {
  if (!deadlinesDesbloqueado()) throw new Error(BLOQUEADO)
  if (estado !== 'abierto' && estado !== 'descartado') throw new Error('Estado inválido')
  await cerrarBorrador(id, estado)
}
