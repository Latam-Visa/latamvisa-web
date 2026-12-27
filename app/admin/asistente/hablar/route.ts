import Anthropic from '@anthropic-ai/sdk'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { deadlinesDesbloqueado } from '@/lib/deadlines/unlock'
import { HERRAMIENTAS, MODELO, instrucciones } from '@/lib/asistente/agente'
import { ejecutar, resumenInicial } from '@/lib/asistente/herramientas'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const maxDuration = 60

const MAX_PASOS = 6
const CERRADA = 'Se cerró tu sesión. Recarga la página y entra de nuevo.'

const cuerpoSchema = z.object({
  mensajes: z
    .array(z.object({ role: z.enum(['user', 'assistant']), content: z.union([z.string().max(4000), z.array(z.object({ type: z.string() }).passthrough())]) }))
    .min(1)
    .max(300),
})

export interface Accion {
  nombre: string
  ok: boolean
  detalle: string | null
}

// Contestar la llamada: saludo con los pendientes del momento (no gasta IA).
export async function GET() {
  if (!deadlinesDesbloqueado()) return NextResponse.json({ error: CERRADA }, { status: 401 })
  try {
    return NextResponse.json({ saludo: (await resumenInicial()).saludo })
  } catch (e) {
    console.error('[ASISTENTE_SALUDO]', e)
    return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo iniciar la llamada' }, { status: 500 })
  }
}

// Un turno: lo que dijo Cristian → herramientas que hagan falta → respuesta.
export async function POST(req: NextRequest) {
  if (!deadlinesDesbloqueado()) return NextResponse.json({ error: CERRADA }, { status: 401 })
  const p = cuerpoSchema.safeParse(await req.json().catch(() => null))
  if (!p.success) return NextResponse.json({ error: 'Petición inválida' }, { status: 400 })

  const mensajes = p.data.mensajes as Anthropic.MessageParam[]
  const nuevos: Anthropic.MessageParam[] = []
  const acciones: Accion[] = []
  const claude = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, timeout: 25_000, maxRetries: 1 })
  const hoy = new Intl.DateTimeFormat('es-CO', { timeZone: 'Australia/Brisbane', dateStyle: 'full' }).format(new Date())
  const responder = (texto: string) => NextResponse.json({ texto, nuevos, acciones })

  try {
    for (let paso = 0; paso < MAX_PASOS; paso++) {
      const r = await claude.messages.create({
        model: MODELO,
        max_tokens: 4000,
        output_config: { effort: 'low' },
        cache_control: { type: 'ephemeral' },
        system: instrucciones(hoy),
        tools: HERRAMIENTAS,
        messages: [...mensajes, ...nuevos],
      })
      const texto = r.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join(' ').trim()

      if (r.stop_reason === 'tool_use') {
        // El contenido completo (incluido el razonamiento) vuelve igual en el siguiente paso.
        nuevos.push({ role: 'assistant', content: r.content as Anthropic.ContentBlockParam[] })
        const pedidas = r.content.filter((b): b is Anthropic.ToolUseBlock => b.type === 'tool_use')
        const resultados: Anthropic.ToolResultBlockParam[] = []
        // En orden: "muévela y márcala" no puede correr al revés.
        for (const t of pedidas) {
          const res = (await ejecutar(t.name, t.input).catch((e) => {
            console.error('[ASISTENTE_HERRAMIENTA]', t.name, e)
            return { ok: false, error: e instanceof Error ? e.message : 'Falló la herramienta' }
          })) as { ok?: boolean; error?: string; titulo?: string; hecha?: string; tarea?: string; cliente?: string }
          const ok = res.ok !== false
          acciones.push({ nombre: t.name, ok, detalle: ok ? res.titulo ?? res.hecha ?? res.tarea ?? res.cliente ?? null : res.error ?? null })
          resultados.push({ type: 'tool_result', tool_use_id: t.id, content: JSON.stringify(res), is_error: !ok })
        }
        nuevos.push({ role: 'user', content: resultados })
        continue
      }

      if (r.stop_reason === 'refusal' || !texto) return responder('Con eso no te puedo ayudar. ¿Miramos otra cosa?')
      nuevos.push({ role: 'assistant', content: r.content as Anthropic.ContentBlockParam[] })
      return responder(texto)
    }
    return responder('Me enredé con esa. ¿Me la pides por partes?')
  } catch (e) {
    console.error('[ASISTENTE_HABLAR]', e)
    let error = 'No pude pensar la respuesta. Intenta de nuevo.'
    if (e instanceof Anthropic.AuthenticationError) error = 'La clave de Claude no sirve. Revisa ANTHROPIC_API_KEY en Vercel.'
    else if (e instanceof Anthropic.RateLimitError) error = 'Claude está ocupado. Espera un momento y repite.'
    else if (e instanceof Anthropic.BadRequestError && /credit balance/i.test(e.message)) error = 'Se acabaron los créditos de la API de Claude.'
    // Si una herramienta ya corrió, que se vea aunque falle la respuesta.
    return NextResponse.json({ error, acciones }, { status: 502 })
  }
}
