import { cookies } from 'next/headers'

// Mientras está en prueba solo entra quien ya tiene la sesión del admin.
// Antes de abrirla al público hay que ponerle un tope de uso por persona.
export function puedeEntrar(): boolean {
  // Solo en el preview de esta rama: ahí ya protege el inicio de sesión de Vercel.
  if (process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_GIT_COMMIT_REF === 'claude/la-previa-ingles') return true
  const clave = (process.env.ADMIN_PASSWORD || '').trim()
  return clave !== '' && cookies().get('admin_auth')?.value === clave
}
