import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`)
  }),
  generateLink: vi.fn(),
  signInWithPassword: vi.fn(),
  resendSend: vi.fn(),
  solicitudPendientePorEmail: vi.fn(),
  activarSolicitud: vi.fn(),
  solicitudPorToken: vi.fn(),
  from: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  redirect: mocks.redirect,
}))

vi.mock('@/lib/supabase/admin', () => ({
  supabaseAdmin: {
    auth: {
      admin: {
        generateLink: mocks.generateLink,
      },
    },
    from: mocks.from,
  },
}))

vi.mock('@/lib/resend', () => ({
  resend: {
    emails: {
      send: mocks.resendSend,
    },
  },
}))

vi.mock('@/lib/portal/supabase', () => ({
  GOOGLE_ACTIVO: false,
  SITIO: 'https://www.latamvisatravel.com',
  clientePortal: () => ({
    auth: {
      signInWithPassword: mocks.signInWithPassword,
      signOut: vi.fn(),
      signInWithOAuth: vi.fn(),
    },
  }),
  usuarioActual: vi.fn(),
}))

vi.mock('@/lib/portal/solicitudes', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/portal/solicitudes')>()
  return {
    ...actual,
    solicitudPendientePorEmail: mocks.solicitudPendientePorEmail,
    activarSolicitud: mocks.activarSolicitud,
    solicitudPorToken: mocks.solicitudPorToken,
  }
})

import { entrar, entrarYActivar, recuperar } from '@/app/(portal)/acciones'
import { construirCorreoActivacion } from '@/lib/emails/portal'

function formDataDe(obj: Record<string, string>) {
  const fd = new FormData()
  for (const [k, v] of Object.entries(obj)) fd.set(k, v)
  return fd
}

const MENSAJE_NEUTRO_RECUPERAR =
  'Si hay una cuenta con ese correo, te llegará un enlace para cambiar la contraseña en unos minutos. Revisa también spam.'
const MENSAJE_SIN_CUENTA =
  "Todavía no has creado tu cuenta. Usa el link que te enviamos por correo y elige 'Crear mi cuenta'."
const TOKEN = 'a'.repeat(64)

describe('portal acciones: recuperar()', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.resendSend.mockResolvedValue({ data: { id: 'mail_1' }, error: null })
  })

  it('cuando generateLink devuelve user_not_found y hay solicitud pendiente, reenvía el correo de activación y mantiene respuesta neutra', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(1_800_000_000_000)
    mocks.generateLink.mockResolvedValue({
      data: { properties: null },
      error: { code: 'user_not_found', status: 404 },
    })
    mocks.solicitudPendientePorEmail.mockResolvedValue({
      id: 'sol-1',
      token: TOKEN,
      email_pago: 'Cliente@Ejemplo.com',
      nombre_cliente: 'Laura Gómez',
      pais: 'usa',
    })

    const res = await recuperar(null, formDataDe({ email: '  Cliente@Ejemplo.com  ' }))

    expect(res).toEqual({ ok: true, mensaje: MENSAJE_NEUTRO_RECUPERAR })
    expect(mocks.solicitudPendientePorEmail).toHaveBeenCalledWith('cliente@ejemplo.com')

    const esperado = construirCorreoActivacion({
      nombre: 'Laura Gómez',
      pais: 'Estados Unidos',
      link: `https://www.latamvisatravel.com/activar/${TOKEN}`,
    })
    const ventanaEsperada = Math.floor(1_800_000_000_000 / 600_000)
    expect(mocks.resendSend).toHaveBeenCalledTimes(1)
    expect(mocks.resendSend).toHaveBeenCalledWith(
      {
        from: 'LATAM VISA <noreply@latamvisatravel.com>',
        to: 'cliente@ejemplo.com',
        subject: esperado.asunto,
        html: esperado.html,
      },
      { idempotencyKey: `recuperar/cliente@ejemplo.com/${ventanaEsperada}` },
    )
    vi.restoreAllMocks()
  })

  it('cuando generateLink devuelve user_not_found y NO hay solicitud pendiente, no manda correo y mantiene respuesta neutra', async () => {
    mocks.generateLink.mockResolvedValue({
      data: { properties: null },
      error: { code: 'user_not_found', status: 404 },
    })
    mocks.solicitudPendientePorEmail.mockResolvedValue(null)

    const res = await recuperar(null, formDataDe({ email: 'nadie@ejemplo.com' }))

    expect(res).toEqual({ ok: true, mensaje: MENSAJE_NEUTRO_RECUPERAR })
    expect(mocks.resendSend).not.toHaveBeenCalled()
  })

  it('cuando generateLink funciona (cuenta existente), envía correo de recuperación normal', async () => {
    mocks.generateLink.mockResolvedValue({
      data: { properties: { hashed_token: 'hash_123' } },
      error: null,
    })

    const res = await recuperar(null, formDataDe({ email: 'existe@ejemplo.com' }))

    expect(res).toEqual({ ok: true, mensaje: MENSAJE_NEUTRO_RECUPERAR })
    expect(mocks.solicitudPendientePorEmail).not.toHaveBeenCalled()
    expect(mocks.resendSend).toHaveBeenCalledTimes(1)
    expect(mocks.resendSend.mock.calls[0][0].subject).toContain('contraseña')
  })
})

describe('portal acciones: entrar() y entrarYActivar()', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('entrar(): con invalid_credentials y solicitud pendiente, avisa que todavía no ha creado su cuenta', async () => {
    mocks.signInWithPassword.mockResolvedValue({
      data: { user: null },
      error: { code: 'invalid_credentials', status: 400 },
    })
    mocks.solicitudPendientePorEmail.mockResolvedValue({
      id: 'sol-1',
      token: TOKEN,
      email_pago: 'nuevo@ejemplo.com',
      nombre_cliente: 'Carlos',
      pais: 'canada',
    })

    const res = await entrar(null, formDataDe({ email: ' Nuevo@Ejemplo.com ', password: 'Password123' }))

    expect(mocks.solicitudPendientePorEmail).toHaveBeenCalledWith('nuevo@ejemplo.com')
    expect(res).toEqual({ ok: false, mensaje: MENSAJE_SIN_CUENTA })
  })

  it('entrar(): con invalid_credentials y SIN solicitud pendiente, devuelve el error normal', async () => {
    mocks.signInWithPassword.mockResolvedValue({
      data: { user: null },
      error: { code: 'invalid_credentials', status: 400 },
    })
    mocks.solicitudPendientePorEmail.mockResolvedValue(null)

    const res = await entrar(null, formDataDe({ email: 'ya@ejemplo.com', password: 'wrong' }))

    expect(res).toEqual({
      ok: false,
      mensaje: 'El correo o la contraseña no coinciden. Revisa e intenta otra vez.',
    })
  })

  it('entrarYActivar(): con invalid_credentials y solicitud pendiente, devuelve mensaje y bandera para cambiar a Crear mi cuenta con el correo', async () => {
    mocks.signInWithPassword.mockResolvedValue({
      data: { user: null },
      error: { code: 'invalid_credentials', status: 400 },
    })
    mocks.solicitudPendientePorEmail.mockResolvedValue({
      id: 'sol-2',
      token: TOKEN,
      email_pago: 'cliente@ejemplo.com',
      nombre_cliente: 'Ana',
      pais: 'usa',
    })

    const res = await entrarYActivar(
      TOKEN,
      null,
      formDataDe({ email: 'Cliente@Ejemplo.com', password: 'Password123' }),
    )

    expect(mocks.solicitudPendientePorEmail).toHaveBeenCalledWith('cliente@ejemplo.com')
    expect(res).toEqual({
      ok: false,
      mensaje: MENSAJE_SIN_CUENTA,
      cambiarACrear: true,
      email: 'cliente@ejemplo.com',
    })
  })

  it('entrarYActivar(): con invalid_credentials y SIN solicitud pendiente, devuelve el error normal sin cambiar de pestaña', async () => {
    mocks.signInWithPassword.mockResolvedValue({
      data: { user: null },
      error: { code: 'invalid_credentials', status: 400 },
    })
    mocks.solicitudPendientePorEmail.mockResolvedValue(null)

    const res = await entrarYActivar(
      TOKEN,
      null,
      formDataDe({ email: 'existe@ejemplo.com', password: 'wrong' }),
    )

    expect(res).toEqual({
      ok: false,
      mensaje: 'El correo o la contraseña no coinciden. Revisa e intenta otra vez.',
    })
  })
})
