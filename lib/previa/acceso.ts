import { cookies } from 'next/headers'

// Mientras está en prueba solo entra quien ya tiene la sesión del admin.
// Antes de abrirla al público hay que ponerle un tope de uso por persona.
export function puedeEntrar(): boolean {
  const clave = (process.env.ADMIN_PASSWORD || '').trim()
  return clave !== '' && cookies().get('admin_auth')?.value === clave
}
