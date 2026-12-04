'use client'

import { Fragment, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AlertCircle, ArrowLeft, ArrowRight, Loader2, Lock } from 'lucide-react'
import type { MarkdownBlock } from '@/lib/reagendamiento/markdown'
import {
  TERMINOS_VERSION,
  calcularPrecioReagendamiento,
  formatearAud,
  formatearFechaCorta,
  type PrecioReagendamiento,
  type ReagendamientoFormDraft,
} from '@/lib/reagendamiento/schema'
import { leerBorradorReagendamiento } from '@/lib/reagendamiento/storage'

interface Props {
  blocks: MarkdownBlock[]
  prices: PrecioReagendamiento[]
}

/** Renderiza negritas (**texto**) sin alterar ni reescribir el contenido. */
function InlineMarkdown({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g)
  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return (
            <strong key={idx} className="font-semibold text-[#111111]">
              {part.slice(2, -2)}
            </strong>
          )
        }
        return <Fragment key={idx}>{part}</Fragment>
      })}
    </>
  )
}

export default function TerminosClient({ blocks, prices }: Props) {
  const router = useRouter()
  const [draft, setDraft] = useState<ReagendamientoFormDraft | null>(null)
  const [listo, setListo] = useState(false)
  const [aceptado, setAceptado] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const guardado = leerBorradorReagendamiento()
    if (!guardado || !guardado.consulados?.length || !guardado.email) {
      router.replace('/reagendamiento-usa')
      return
    }
    setDraft(guardado)
    setListo(true)
  }, [router])

  const calculo = useMemo(() => {
    if (!draft) return null
    return calcularPrecioReagendamiento(prices, draft.consulados.length, draft.num_aplicantes)
  }, [draft, prices])

  const handlePagar = async () => {
    if (!draft || !aceptado || enviando) return
    setEnviando(true)
    setError('')

    try {
      const res = await fetch('/api/checkout/reagendamiento', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...draft,
          terminos_aceptados: true,
          terminos_version: TERMINOS_VERSION,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.url) {
        setError(data.error || 'No pudimos iniciar el pago. Revisa tus datos e intenta de nuevo.')
        setEnviando(false)
        return
      }
      window.location.href = data.url
    } catch {
      setError('Error de conexión al preparar el pago. Intenta de nuevo.')
      setEnviando(false)
    }
  }

  if (!listo || !draft) {
    return (
      <div className="min-h-screen bg-[#FAFAF7] flex items-center justify-center p-6 font-funnel text-[#525252]">
        <Loader2 className="w-6 h-6 animate-spin text-[#5B6A00] mr-2.5" />
        Cargando resumen...
      </div>
    )
  }

  const personasTxt =
    draft.num_aplicantes === 1 ? '1 persona' : `${draft.num_aplicantes} personas`

  return (
    <div className="min-h-screen bg-[#FAFAF7] text-[#111111] font-funnel overflow-x-hidden selection:bg-[#C8FF00]/40 selection:text-[#111111]">
      {/* Header */}
      <header className="w-full bg-white/90 backdrop-blur-md border-b border-[#E5E5E5] sticky top-0 z-30">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-4">
          <Link href="/" className="inline-flex items-center hover:opacity-80 transition-opacity">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="LATAM VISA" className="h-10 sm:h-12 w-auto object-contain" />
          </Link>
          <Link
            href="/reagendamiento-usa"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#525252] hover:text-[#111111] transition-colors min-h-[40px]"
          >
            <ArrowLeft className="w-4 h-4" />
            Editar solicitud
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10 pb-20 space-y-6">
        {/* Resumen de la solicitud */}
        <section className="rounded-2xl border border-[#C8FF00]/60 bg-gradient-to-br from-[#B22234]/10 via-white to-[#3C3B6E]/10 p-5 sm:p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <span className="font-iceland text-[#5B6A00] font-bold text-xs tracking-[0.2em] uppercase border border-[#5B6A00]/30 bg-[#C8FF00]/25 px-3 py-1 rounded-sm">
              RESUMEN DE TU SOLICITUD
            </span>
            {calculo && (
              <span className="font-funnel font-bold text-xl sm:text-2xl text-[#111111]">
                Total: AUD {formatearAud(calculo.totalAud)}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div className="bg-white/80 rounded-xl border border-[#E5E5E5] p-3.5">
              <div className="text-xs text-[#525252] mb-1">Ciudades</div>
              <div className="font-semibold text-[#111111]">{draft.consulados.join(', ')}</div>
            </div>
            <div className="bg-white/80 rounded-xl border border-[#E5E5E5] p-3.5">
              <div className="text-xs text-[#525252] mb-1">Ventana de fechas</div>
              <div className="font-semibold text-[#111111]">
                {formatearFechaCorta(draft.ventana_inicio)} — {formatearFechaCorta(draft.ventana_fin)}
              </div>
            </div>
            <div className="bg-white/80 rounded-xl border border-[#E5E5E5] p-3.5">
              <div className="text-xs text-[#525252] mb-1">Personas</div>
              <div className="font-semibold text-[#111111]">{personasTxt}</div>
            </div>
          </div>
        </section>

        {/* Términos renderizados tal cual desde content/terminos-reagendamiento.md */}
        <article className="bg-white border border-[#E5E5E5] rounded-2xl p-5 sm:p-8 shadow-sm space-y-4">
          {blocks.map((block, index) => {
            if (block.type === 'h1') {
              return (
                <h1
                  key={index}
                  className="font-monument font-black text-xl sm:text-2xl text-[#111111] leading-snug"
                >
                  {block.text}
                </h1>
              )
            }
            if (block.type === 'h2') {
              return (
                <h2
                  key={index}
                  className="font-monument font-bold text-sm sm:text-base text-[#2F4A00] pt-4"
                >
                  {block.text}
                </h2>
              )
            }
            if (block.type === 'hr') {
              return <hr key={index} className="border-[#E5E5E5] my-4" />
            }
            if (block.type === 'ul') {
              return (
                <ul key={index} className="list-disc pl-5 space-y-2 text-sm sm:text-[15px] text-[#333333] leading-relaxed">
                  {block.items.map((item, idx) => (
                    <li key={idx}>
                      <InlineMarkdown text={item} />
                    </li>
                  ))}
                </ul>
              )
            }
            if (block.type === 'ol') {
              return (
                <ol key={index} className="list-decimal pl-5 space-y-2 text-sm sm:text-[15px] text-[#333333] leading-relaxed">
                  {block.items.map((item, idx) => (
                    <li key={idx}>
                      <InlineMarkdown text={item} />
                    </li>
                  ))}
                </ol>
              )
            }
            if (block.type === 'table') {
              return (
                <div key={index} className="overflow-x-auto rounded-xl border border-[#E5E5E5]">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-[#F5F5F0] border-b border-[#E5E5E5]">
                        {block.headers.map((h, hi) => (
                          <th key={hi} className="px-4 py-3 font-semibold text-[#111111]">
                            <InlineMarkdown text={h} />
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {block.rows.map((row, ri) => (
                        <tr
                          key={ri}
                          className="border-b last:border-b-0 border-[#E5E5E5] bg-white"
                        >
                          {row.map((cell, ci) => (
                            <td key={ci} className="px-4 py-3 text-[#333333] align-top leading-relaxed">
                              <InlineMarkdown text={cell} />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            }
            return (
              <p key={index} className="text-sm sm:text-[15px] text-[#333333] leading-relaxed">
                <InlineMarkdown text={block.text} />
              </p>
            )
          })}
        </article>

        {/* Aceptación y botón de pago */}
        <section className="bg-white border border-[#E5E5E5] rounded-2xl p-5 sm:p-7 shadow-sm space-y-5">
          <label className="flex items-start gap-3 cursor-pointer p-4 rounded-xl bg-[#FAFAF7] border border-[#E5E5E5] hover:border-[#C8FF00] transition-colors">
            <input
              type="checkbox"
              checked={aceptado}
              onChange={(e) => {
                setAceptado(e.target.checked)
                if (error) setError('')
              }}
              className="mt-0.5 h-5 w-5 rounded border-[#D4D4D4] accent-[#2F4A00] shrink-0 cursor-pointer"
            />
            <span className="text-sm sm:text-[15px] font-medium text-[#111111] leading-snug">
              He leído y acepto los Términos y Condiciones (versión {TERMINOS_VERSION})
            </span>
          </label>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3.5 text-sm text-[#B91C1C]"
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-2 text-xs text-[#525252]">
              <Lock className="w-4 h-4 text-[#5B6A00] shrink-0" />
              <span>Pago seguro con Stripe · Nunca te pediremos tu contraseña del portal</span>
            </div>

            <button
              type="button"
              onClick={handlePagar}
              disabled={!aceptado || enviando}
              className="w-full sm:w-auto min-h-[52px] px-7 py-3.5 rounded-xl bg-[#C8FF00] text-[#111111] font-monument text-xs sm:text-sm uppercase tracking-wide font-bold hover:bg-[#b5eb00] active:scale-[0.99] transition-all disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 shadow-[0_6px_20px_-6px_rgba(91,106,0,0.35)]"
            >
              {enviando ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Abriendo pago...</span>
                </>
              ) : (
                <>
                  <span>Acepto y continuar al pago</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </section>
      </main>
    </div>
  )
}
