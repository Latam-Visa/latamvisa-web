import Anthropic from '@anthropic-ai/sdk'
import { NextRequest, NextResponse } from 'next/server'
import { puedeEntrar } from '@/lib/previa/acceso'
import { FORMATO_CIERRE, FORMATO_TURNO, cierreSchema, instrucciones, mensajes, pedidoSchema, turnoSchema } from '@/lib/previa/agente'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const MODELO = 'claude-haiku-5-5'

export async function POST(req: NextRequest) {
  if (!puedeEntrar()) return NextResponse.json({ error: 'Se cerró tu sesión. Recarga la página y entra de nuevo.' }, { status: 401 })
  const p = pedidoSchema.safeParse(await req.json().catch(() => null))
  if (!p.success) return NextResponse.json({ error: 'Cuéntame un poquito más y volvemos a intentar.' }, { status: 400 })
  const cierre = p.data.accion === 'cierre'

  try {
    const claude = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, timeout: 25_000, maxRetries: 1 })
    const r = await claude.messages.create({
      model: MODELO,
      max_tokens: 4000,
      output_config: { effort: 'low', format: { type: 'json_schema', schema: cierre ? FORMATO_CIERRE : FORMATO_TURNO } },
      system: instrucciones(p.data),
      messages: mensajes(p.data),
    })
    if (r.stop_reason === 'refusal') return NextResponse.json({ error: 'Esa escena no la podemos ensayar. Probemos con otra.' }, { status: 422 })
    if (r.stop_reason !== 'end_turn') throw new Error(`Respuesta incompleta: ${r.stop_reason}`)
    const texto = r.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('')
    return NextResponse.json((cierre ? cierreSchema : turnoSchema).parse(JSON.parse(texto)))
  } catch (e) {
    console.error('[PREVIA_HABLAR]', e)
    let error = 'Se nos fue la señal un momento. Intenta otra vez.'
    if (e instanceof Anthropic.AuthenticationError) error = 'La clave de Claude no sirve en este sitio. Revisa ANTHROPIC_API_KEY en Vercel.'
    else if (e instanceof Anthropic.RateLimitError) error = 'Hay mucha gente ensayando. Espera un momento y repite.'
    return NextResponse.json({ error }, { status: 502 })
  }
}
