// Extracción de texto de PDFs en el servidor (sin binarios nativos, compatible con Vercel).
// Permite analizar extractos bancarios largos (p. ej. 2 años / 100+ páginas) sin chocar
// con el límite de 100 páginas ni con el alto costo de tokens de enviar PDFs como imágenes.

import { limpiarPdf } from './pdf-utils'

export const MIN_CHARS_PDF_DIGITAL = 150
export const MAX_CHARS_TEXTO_PDF = 110_000

export interface TextoPdfExtraido {
  texto: string
  totalPaginas: number
  recortado: boolean
  paginasOmitidas: number
}

function normalizarPagina(pagina: string): string {
  return pagina
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/**
 * Une las páginas de un PDF respetando el límite de caracteres.
 * Si el extracto es muy largo (p. ej. 2 años de movimientos), conserva el inicio y el final
 * por partes iguales para cubrir tanto extractos ordenados del más reciente al más antiguo
 * como del más antiguo al más reciente, sin perder encabezados ni saldos actuales.
 */
export function compactarPaginasTexto(
  paginasCrudas: string[],
  maxChars: number = MAX_CHARS_TEXTO_PDF,
): TextoPdfExtraido | null {
  const paginas = paginasCrudas.map(normalizarPagina)
  const totalPaginas = paginas.length
  const totalCharsUtiles = paginas.reduce((acc, p) => acc + p.replace(/\s+/g, '').length, 0)
  if (totalCharsUtiles < MIN_CHARS_PDF_DIGITAL) return null

  const marcadas = paginas.map((p, idx) => (p ? `--- Página ${idx + 1}/${totalPaginas} ---\n${p}` : ''))
  const completo = marcadas.filter(Boolean).join('\n\n')
  if (completo.length <= maxChars) {
    return { texto: completo, totalPaginas, recortado: false, paginasOmitidas: 0 }
  }

  const mitad = Math.floor(maxChars / 2)
  const inicio: string[] = []
  let usadoInicio = 0
  let ultimaInicio = -1
  for (let i = 0; i < marcadas.length; i++) {
    const bloque = marcadas[i]
    if (!bloque) continue
    if (inicio.length > 0 && usadoInicio + bloque.length + 2 > mitad) break
    inicio.push(bloque.length > mitad ? bloque.slice(0, mitad) : bloque)
    usadoInicio += Math.min(bloque.length, mitad) + 2
    ultimaInicio = i
  }

  const fin: string[] = []
  let usadoFin = 0
  let primeraFin = marcadas.length
  for (let i = marcadas.length - 1; i > ultimaInicio; i--) {
    const bloque = marcadas[i]
    if (!bloque) continue
    if (fin.length > 0 && usadoFin + bloque.length + 2 > mitad) break
    fin.unshift(bloque.length > mitad ? bloque.slice(-mitad) : bloque)
    usadoFin += Math.min(bloque.length, mitad) + 2
    primeraFin = i
  }

  const paginasOmitidas = Math.max(0, primeraFin - ultimaInicio - 1)
  const separador = `\n\n[... se omitieron ${paginasOmitidas} páginas intermedias de un extracto de ${totalPaginas} páginas para priorizar saldos y movimientos recientes ...]\n\n`
  const texto = fin.length > 0 ? `${inicio.join('\n\n')}${separador}${fin.join('\n\n')}` : inicio.join('\n\n')

  return {
    texto,
    totalPaginas,
    recortado: paginasOmitidas > 0 || texto.length < completo.length,
    paginasOmitidas,
  }
}

export async function extraerTextoPdf(contenido: Buffer): Promise<TextoPdfExtraido | null> {
  try {
    const { extractText, getDocumentProxy } = await import('unpdf')
    const limpio = limpiarPdf(contenido)
    const doc = await getDocumentProxy(new Uint8Array(limpio))
    const { text } = await extractText(doc, { mergePages: false })
    const paginas = Array.isArray(text) ? text : [String(text || '')]
    return compactarPaginasTexto(paginas)
  } catch (err) {
    const e = err as { name?: string }
    console.error('[FINANZAS] extracción local de texto PDF falló', { tipo: e?.name ?? 'Error' })
    return null
  }
}
