import { beforeEach, describe, expect, it, vi } from 'vitest'

const { generateLinkMock, sendEmailMock, headersMock } = vi.hoisted(() => ({
  generateLinkMock: vi.fn(),
  sendEmailMock: vi.fn(),
  headersMock: vi.fn(),
}))

vi.mock('next/headers', () => ({ headers: headersMock }))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('next/navigation', () => ({ redirect: vi.fn() }))
vi.mock('@/lib/supabase/admin', () => ({
  supabaseAdmin: {
    auth: {
      admin: {
        generateLink: generateLinkMock,
      },
    },
  },
}))
vi.mock('@/lib/resend', () => ({
  resend: {
    emails: {
      send: sendEmailMock,
    },
  },
}))

import { construirCorreoAccesoFinanzas } from '@/lib/emails/finanzas'
import { entrarConEmail } from '@/app/finanzas/actions'

describe('Correo de acceso LATAM VISA Cashflow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    headersMock.mockReturnValue(
      new Headers({
        'x-forwarded-host': 'www.latamvisatravel.com',
        'x-forwarded-proto': 'https',
      }),
    )
  })

  it('construye un correo HTML con marca LATAM VISA Cashflow y enlace escapado', () => {
    const link = 'https://www.latamvisatravel.com/finanzas/auth/confirm?token_hash=abc123&type=magiclink'
    const { asunto, html } = construirCorreoAccesoFinanzas({ link })

    expect(asunto).toBe('Tu enlace para entrar a LATAM VISA Cashflow')
    expect(html).toContain('LATAM VISA')
    expect(html).toContain('Cashflow')
    expect(html).toContain('#2F4A00')
    expect(html).toContain('#C8FF00')
    expect(html).toContain('Entrar a mi cuenta')
    expect(html).toContain('token_hash=abc123&amp;type=magiclink')
    expect(html).not.toContain('Supabase Auth')
    expect(html).not.toContain('Your sign-in link')
    expect(html.toLowerCase()).not.toContain('asesoría migratoria')
  })

  it('genera el enlace con supabaseAdmin y lo envía por Resend con marca propia', async () => {
    generateLinkMock.mockResolvedValue({
      data: {
        properties: {
          hashed_token: 'tok_xyz_123',
          verification_type: 'magiclink',
        },
      },
      error: null,
    })
    sendEmailMock.mockResolvedValue({ data: { id: 'email_1' }, error: null })

    const fd = new FormData()
    fd.set('email', '  Cliente@Ejemplo.com ')

    const res = await entrarConEmail(null, fd)

    expect(res.ok).toBe(true)
    expect(generateLinkMock).toHaveBeenCalledWith({
      type: 'magiclink',
      email: 'cliente@ejemplo.com',
    })
    expect(sendEmailMock).toHaveBeenCalledTimes(1)
    const [payload, opts] = sendEmailMock.mock.calls[0]
    expect(payload.from).toBe('LATAM VISA <noreply@latamvisatravel.com>')
    expect(payload.to).toBe('cliente@ejemplo.com')
    expect(payload.subject).toBe('Tu enlace para entrar a LATAM VISA Cashflow')
    expect(payload.html).toContain(
      'https://www.latamvisatravel.com/finanzas/auth/confirm?token_hash=tok_xyz_123&amp;type=magiclink',
    )
    expect(opts.idempotencyKey).toMatch(/^finanzas-acceso\/cliente@ejemplo\.com\//)
  })

  it('valida correo inválido y maneja fallos de Resend sin romper', async () => {
    const fdInvalido = new FormData()
    fdInvalido.set('email', 'no-es-correo')
    const r1 = await entrarConEmail(null, fdInvalido)
    expect(r1.ok).toBe(false)
    expect(generateLinkMock).not.toHaveBeenCalled()

    generateLinkMock.mockResolvedValue({
      data: { properties: { hashed_token: 'tok_1', verification_type: 'signup' } },
      error: null,
    })
    sendEmailMock.mockResolvedValue({ data: null, error: { message: 'rate_limit' } })

    const fdOk = new FormData()
    fdOk.set('email', 'nuevo@ejemplo.com')
    const r2 = await entrarConEmail(null, fdOk)
    expect(r2.ok).toBe(false)
  })
})
