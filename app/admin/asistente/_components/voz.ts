// Oído y voz del navegador (Web Speech API): gratis, sin cuentas ni claves.
// TypeScript no trae los tipos de SpeechRecognition.

import { enFrases } from '@/lib/asistente/texto'

interface Reconocedor {
  lang: string
  continuous: boolean
  interimResults: boolean
  start(): void
  abort(): void
  onresult: ((e: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
}

function clase(): (new () => Reconocedor) | null {
  const w = window as unknown as Record<string, new () => Reconocedor>
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export const puedeOir = () => typeof window !== 'undefined' && clase() !== null

export type FinEscucha = { texto: string } | { error: 'permiso' | 'silencio' | 'falla' }

// Oye UNA intervención. Devuelve cómo cancelarla.
export function escuchar(alOir: (parcial: string) => void, alTerminar: (f: FinEscucha) => void, idioma = 'es-CO'): () => void {
  const C = clase()
  if (!C) {
    alTerminar({ error: 'falla' })
    return () => {}
  }
  const r = new C()
  r.lang = idioma
  r.continuous = false
  r.interimResults = true
  let texto = ''
  let error: 'permiso' | 'silencio' | 'falla' = 'silencio'
  let cerrado = false
  const terminar = () => {
    if (cerrado) return
    cerrado = true
    alTerminar(texto.trim() ? { texto: texto.trim() } : { error })
  }
  r.onresult = (e) => {
    texto = Array.from(e.results).map((x) => x[0].transcript).join(' ')
    alOir(texto)
  }
  r.onerror = (e) => {
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed') error = 'permiso'
    else if (e.error !== 'no-speech' && e.error !== 'aborted') error = 'falla'
  }
  // Safari a veces termina sin marcar el resultado como final: manda onend.
  r.onend = terminar
  try {
    r.start()
  } catch {
    error = 'falla'
    terminar()
  }
  return () => {
    cerrado = true
    r.abort()
  }
}

const ORDEN = ['es-CO', 'es-US', 'es-MX', 'es-419', 'es']
// La Previa ensaya con acento australiano primero.
const ORDEN_INGLES = ['en-AU', 'en-NZ', 'en-GB', 'en-US', 'en']

export const vocesEspanol = () => voces(ORDEN)
export const vocesIngles = () => voces(ORDEN_INGLES)

function voces(orden: string[]): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !window.speechSynthesis) return []
  const base = orden[orden.length - 1]
  const rango = (v: SpeechSynthesisVoice) => {
    const l = v.lang.replace('_', '-')
    const i = orden.findIndex((o) => l === o || (o === base && l.startsWith(base)))
    return i * 2 + (/natural|premium|enhanced|mejorada|google/i.test(v.name) ? 0 : 1)
  }
  return speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith(base)).sort((a, b) => rango(a) - rango(b))
}

// iPhone solo deja hablar si la primera voz sale de un toque.
export function despertarVoz() {
  if (!window.speechSynthesis) return
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(' ')
  u.volume = 0
  speechSynthesis.speak(u)
}

// Dice el texto frase por frase. Devuelve cómo callarla.
export function hablar(texto: string, nombreVoz: string | null, alTerminar: () => void, opciones: { ingles?: boolean; velocidad?: number } = {}): () => void {
  let vivo = true
  let reloj: ReturnType<typeof setTimeout> | undefined
  const frases = enFrases(texto)
  const disponibles = opciones.ingles ? vocesIngles() : vocesEspanol()
  const voz = disponibles.find((v) => v.name === nombreVoz) ?? disponibles[0]

  const decir = (i: number) => {
    if (!vivo) return
    if (i >= frases.length || !window.speechSynthesis) {
      vivo = false
      alTerminar()
      return
    }
    const u = new SpeechSynthesisUtterance(frases[i])
    u.lang = voz?.lang ?? (opciones.ingles ? 'en-AU' : 'es-MX')
    if (voz) u.voice = voz
    u.rate = opciones.velocidad ?? 1.05
    let paso = false
    const seguir = () => {
      if (paso) return
      paso = true
      clearTimeout(reloj)
      decir(i + 1)
    }
    u.onend = seguir
    u.onerror = seguir
    // Algunos navegadores nunca avisan que terminaron.
    reloj = setTimeout(seguir, 4000 + (frases[i].length * 130) / Math.min(1, u.rate))
    speechSynthesis.speak(u)
  }
  decir(0)
  return () => {
    vivo = false
    clearTimeout(reloj)
    window.speechSynthesis?.cancel()
  }
}
