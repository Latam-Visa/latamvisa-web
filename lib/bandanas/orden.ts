import type Stripe from 'stripe'
import type { Resend } from 'resend'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { MAX_CANTIDAD } from './config'
import { leerItems } from './items'

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

/* Guarda la venta (uno o varios productos) y avisa al admin. Idempotente: la orden
   por stripe_session_id (único), el detalle por (orden, producto) y el correo por
   clave en Resend. Lanza si algo falla, para que el webhook responda 500 y Stripe reintente. */
export async function registrarOrdenBandana(session: Stripe.Checkout.Session, resend: Resend) {
  if (session.payment_status !== 'paid') return
  const items = leerItems(session.metadata, MAX_CANTIDAD)
  if (!items.length) throw new Error(`bandanas: la sesión ${session.id} no trae productos válidos en la metadata`)

  // Según la versión de la API, la dirección llega en un campo u otro.
  const s = session as any
  const envio = s.collected_information?.shipping_details ?? s.shipping_details ?? null
  const unico = items.length === 1 ? items[0] : null
  const orden = {
    stripe_session_id: session.id,
    stripe_payment_intent: typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id ?? null,
    // Con un solo producto se llenan también las columnas viejas; con varios, el detalle va en bandana_order_items.
    product_id: unico?.productId ?? null,
    quantity: unico?.quantity ?? null,
    amount_aud: (session.amount_total || 0) / 100, // incluye envío
    customer_name: session.customer_details?.name ?? envio?.name ?? null,
    customer_email: session.customer_details?.email ?? null,
    shipping_address: envio ? { ...envio, phone: session.customer_details?.phone ?? null } : null,
  }
  // ignoreDuplicates: un reintento no pisa el estado (p. ej. ya marcada como enviada).
  const { error } = await supabaseAdmin.from('bandana_orders').upsert(orden, { onConflict: 'stripe_session_id', ignoreDuplicates: true })
  if (error) throw new Error(`bandana_orders: ${error.message}`)

  const { data: fila, error: filaError } = await supabaseAdmin.from('bandana_orders').select('id').eq('stripe_session_id', session.id).single()
  if (filaError || !fila) throw new Error(`bandana_orders (id): ${filaError?.message || 'no se encontró la orden'}`)

  const ids = items.map((i) => i.productId)
  const { data: productos, error: prodError } = await supabaseAdmin.from('bandana_products').select('id, name, price_aud').in('id', ids)
  if (prodError) throw new Error(`bandana_products: ${prodError.message}`)
  const porId = new Map((productos || []).map((p) => [p.id as string, p]))

  const detalle = items.map((i) => ({
    order_id: fila.id,
    product_id: i.productId,
    quantity: i.quantity,
    unit_price_aud: i.unitCents != null ? i.unitCents / 100 : Number(porId.get(i.productId)?.price_aud ?? 0),
  }))
  const { error: detError } = await supabaseAdmin.from('bandana_order_items').upsert(detalle, { onConflict: 'order_id,product_id', ignoreDuplicates: true })
  if (detError) throw new Error(`bandana_order_items: ${detError.message}`)

  const a = envio?.address || {}
  const direccion = [a.line1, a.line2, a.city, a.state, a.postal_code, a.country].filter(Boolean).join(', ')
  const lineas = items.map((i) => `${i.quantity} × ${porId.get(i.productId)?.name || 'producto'}`)
  const campos: [string, string][] = [
    ['Productos', lineas.map(esc).join('<br>')],
    ['Total (con envío)', `$${orden.amount_aud.toFixed(2)} AUD`],
    ['Nombre', esc(orden.customer_name) || '—'],
    ['Correo', esc(orden.customer_email) || '—'],
    ['Teléfono', esc(session.customer_details?.phone) || '—'],
    ['Dirección', esc(direccion) || '—'],
    ['Pago en Stripe', esc(orden.stripe_payment_intent) || '—'],
  ]
  const { error: mailError } = await resend.emails.send(
    {
      from: 'LATAM VISA <noreply@latamvisatravel.com>',
      to: process.env.RESEND_ADMIN_EMAIL || 'future@latamvisas.com.au',
      subject: items.length === 1 ? `Nueva preorden: ${lineas[0]}` : `Nueva preorden: ${items.length} productos`,
      html: campos.map(([k, v]) => `<p><strong>${k}:</strong> ${v}</p>`).join(''),
    },
    { idempotencyKey: `bandana/${session.id}` },
  )
  if (mailError) throw new Error(`Resend: ${mailError.message}`)
}
