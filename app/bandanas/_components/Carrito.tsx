"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { MAX_CANTIDAD, MAX_PRODUCTOS_CARRITO } from '@/lib/bandanas/config'

/* Carrito de la tienda. Vive en el navegador (localStorage), sin cuenta.
   Los precios guardados aquí son solo para mostrar: al pagar, el servidor
   los vuelve a leer de la base de datos. */

export interface LineaCarrito {
  productId: string
  slug: string
  name: string
  price: number
  image: string | null
  quantity: number
}

interface Contexto {
  lineas: LineaCarrito[]
  cantidad: number
  subtotal: number
  /** El carrito ya se leyó del navegador. */
  listo: boolean
  abierto: boolean
  abrir: () => void
  cerrar: () => void
  agregar: (l: Omit<LineaCarrito, 'quantity'>, n: number) => { ok: boolean; mensaje?: string }
  cambiar: (productId: string, n: number) => void
  quitar: (productId: string) => void
  vaciar: () => void
}

const CLAVE = 'bandanas-carrito-v1'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const Ctx = createContext<Contexto | null>(null)

export function useCarrito(): Contexto {
  const c = useContext(Ctx)
  if (!c) throw new Error('useCarrito debe usarse dentro de <CarritoProvider>')
  return c
}

// Lo guardado puede estar viejo o manipulado: se revisa todo antes de usarlo.
function leer(): LineaCarrito[] {
  try {
    const crudo = JSON.parse(localStorage.getItem(CLAVE) || '[]')
    if (!Array.isArray(crudo)) return []
    const vistos = new Set<string>()
    const out: LineaCarrito[] = []
    for (const l of crudo) {
      if (!l || typeof l.productId !== 'string' || !UUID.test(l.productId) || vistos.has(l.productId)) continue
      const quantity = Math.floor(Number(l.quantity))
      const price = Number(l.price)
      if (!(quantity >= 1) || !(price >= 0)) continue
      vistos.add(l.productId)
      out.push({
        productId: l.productId,
        slug: String(l.slug || '').slice(0, 80),
        name: String(l.name || '').slice(0, 120),
        price,
        image: typeof l.image === 'string' ? l.image.slice(0, 300) : null,
        quantity: Math.min(MAX_CANTIDAD, quantity),
      })
      if (out.length >= MAX_PRODUCTOS_CARRITO) break
    }
    return out
  } catch {
    return []
  }
}

export function CarritoProvider({ children }: { children: React.ReactNode }) {
  const [lineas, setLineas] = useState<LineaCarrito[]>([])
  const [abierto, setAbierto] = useState(false)
  const [listo, setListo] = useState(false)

  // Se lee al montar (no antes) para que servidor y navegador pinten lo mismo.
  useEffect(() => {
    setLineas(leer())
    setListo(true)
    // Otra pestaña cambió el carrito.
    const alCambiar = (e: StorageEvent) => { if (e.key === CLAVE) setLineas(leer()) }
    window.addEventListener('storage', alCambiar)
    return () => window.removeEventListener('storage', alCambiar)
  }, [])

  useEffect(() => {
    if (!listo) return
    try { localStorage.setItem(CLAVE, JSON.stringify(lineas)) } catch { /* sin espacio o modo privado */ }
  }, [lineas, listo])

  const agregar = useCallback<Contexto['agregar']>((l, n) => {
    const cantidad = Math.floor(n)
    if (!(cantidad >= 1)) return { ok: false, mensaje: 'Elige al menos una unidad.' }
    let resultado: ReturnType<Contexto['agregar']> = { ok: true }
    setLineas((actual) => {
      const previa = actual.find((x) => x.productId === l.productId)
      if (!previa && actual.length >= MAX_PRODUCTOS_CARRITO) {
        resultado = { ok: false, mensaje: `Máximo ${MAX_PRODUCTOS_CARRITO} productos distintos por pedido.` }
        return actual
      }
      const nueva = Math.min(MAX_CANTIDAD, (previa?.quantity || 0) + cantidad)
      if (previa && previa.quantity >= MAX_CANTIDAD) {
        resultado = { ok: false, mensaje: `Ya tienes el máximo (${MAX_CANTIDAD}) de este producto.` }
        return actual
      }
      // Se actualiza nombre y precio con lo que se ve ahora en la página.
      return previa ? actual.map((x) => (x.productId === l.productId ? { ...x, ...l, quantity: nueva } : x)) : [...actual, { ...l, quantity: nueva }]
    })
    return resultado
  }, [])

  const cambiar = useCallback((productId: string, n: number) => {
    const q = Math.floor(n)
    setLineas((actual) => (q < 1 ? actual.filter((x) => x.productId !== productId) : actual.map((x) => (x.productId === productId ? { ...x, quantity: Math.min(MAX_CANTIDAD, q) } : x))))
  }, [])
  const quitar = useCallback((productId: string) => setLineas((a) => a.filter((x) => x.productId !== productId)), [])
  const vaciar = useCallback(() => setLineas([]), [])
  const abrir = useCallback(() => setAbierto(true), [])
  const cerrar = useCallback(() => setAbierto(false), [])

  const valor = useMemo<Contexto>(() => ({
    lineas,
    cantidad: lineas.reduce((s, l) => s + l.quantity, 0),
    subtotal: lineas.reduce((s, l) => s + l.price * l.quantity, 0),
    listo, abierto, abrir, cerrar, agregar, cambiar, quitar, vaciar,
  }), [lineas, listo, abierto, abrir, cerrar, agregar, cambiar, quitar, vaciar])

  return (
    <Ctx.Provider value={valor}>
      {children}
    </Ctx.Provider>
  )
}
