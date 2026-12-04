// Productos de una compra de la tienda. Viajan en la metadata de Stripe como
// texto JSON: [[id, cantidad, centavos], ...]. Lógica pura, sin red.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export interface ItemOrden {
  productId: string
  quantity: number
  /** Precio unitario en centavos al momento de pagar (null en pedidos viejos, de un solo producto). */
  unitCents: number | null
}

export function codificarItems(items: ItemOrden[]): string {
  return JSON.stringify(items.map((i) => [i.productId, i.quantity, i.unitCents ?? 0]))
}

/** Lee los productos de la metadata. Acepta el formato nuevo (`items`) y el viejo (`product_id` + `quantity`). */
export function leerItems(meta: Record<string, string> | null | undefined, maxCantidad = 10): ItemOrden[] {
  const m = meta || {}
  const valido = (id: unknown, q: unknown) => typeof id === 'string' && UUID.test(id) && Number.isInteger(q) && (q as number) >= 1 && (q as number) <= maxCantidad
  if (m.items) {
    let crudo: unknown
    try { crudo = JSON.parse(m.items) } catch { return [] }
    if (!Array.isArray(crudo)) return []
    const porId = new Map<string, ItemOrden>()
    for (const fila of crudo) {
      if (!Array.isArray(fila)) return []
      const [id, q, c] = fila
      if (!valido(id, q) || !Number.isInteger(c) || (c as number) < 0) return []
      const previo = porId.get(id as string)
      porId.set(id as string, { productId: id as string, quantity: Math.min(maxCantidad, (previo?.quantity || 0) + (q as number)), unitCents: c as number })
    }
    return Array.from(porId.values())
  }
  const q = Number(m.quantity)
  return valido(m.product_id, q) ? [{ productId: m.product_id, quantity: q, unitCents: null }] : []
}
