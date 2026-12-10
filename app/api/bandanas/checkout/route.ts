import { NextResponse } from 'next/server'
import Stripe from 'stripe'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { isUuid } from '@/lib/staffing'
import { BANNER_PREVENTA, MAX_CANTIDAD, MAX_PRODUCTOS_CARRITO, VENTA_ABIERTA } from '@/lib/bandanas/config'
import { costoEnvio } from '@/lib/bandanas/envio'
import { codificarItems, type ItemOrden } from '@/lib/bandanas/items'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  if (!VENTA_ABIERTA) return NextResponse.json({ error: 'La preventa todavía no está abierta.' }, { status: 403 })
  try {
    const body = await req.json()
    // Carrito: { items: [{ productId, quantity }] }. También acepta un solo producto: { productId, quantity }.
    const crudos: unknown[] = Array.isArray(body?.items) ? body.items : [{ productId: body?.productId, quantity: body?.quantity }]
    const cantidades = new Map<string, number>()
    for (const it of crudos as { productId?: unknown; quantity?: unknown }[]) {
      if (!isUuid(it?.productId) || !Number.isInteger(it?.quantity) || (it.quantity as number) < 1 || (it.quantity as number) > MAX_CANTIDAD) {
        return NextResponse.json({ error: 'Pedido inválido.' }, { status: 400 })
      }
      cantidades.set(it.productId, Math.min(MAX_CANTIDAD, (cantidades.get(it.productId) || 0) + (it.quantity as number)))
    }
    if (cantidades.size < 1 || cantidades.size > MAX_PRODUCTOS_CARRITO) {
      return NextResponse.json({ error: 'Pedido inválido.' }, { status: 400 })
    }

    // El precio sale siempre de la base de datos, nunca del navegador.
    const { data: productos, error } = await supabaseAdmin
      .from('bandana_products')
      .select('id, slug, name, price_aud, images, tipo')
      .in('id', Array.from(cantidades.keys()))
      .eq('active', true)
    if (error) throw new Error(error.message)
    if (!productos || productos.length !== cantidades.size) {
      return NextResponse.json({ error: 'Algún producto del carrito ya no está disponible.' }, { status: 404 })
    }

    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string)
    const sitio = process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_SITE_URL || 'https://www.latamvisatravel.com'
    const items: ItemOrden[] = productos.map((p) => ({
      productId: p.id,
      quantity: cantidades.get(p.id)!,
      unitCents: Math.round(Number(p.price_aud) * 100),
    }))
    const unidades = items.reduce((t, i) => t + i.quantity, 0)
    // `tipo: bandana` separa estas ventas de las de visas (webhook y n8n).
    const metadata = { tipo: 'bandana', items: codificarItems(items) }

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: productos.map((p) => {
        const foto = (p.images as string[] | null)?.[0]
        const url = foto?.startsWith('/') ? `${sitio}${foto}` : foto
        return {
          quantity: cantidades.get(p.id)!,
          price_data: {
            currency: 'aud',
            unit_amount: Math.round(Number(p.price_aud) * 100),
            product_data: {
              name: `${p.tipo === 'bandana' && !/^bandana\b/i.test(p.name) ? 'Bandana ' : ''}${p.name} (preventa)`,
              ...(url?.startsWith('https://') ? { images: [url] } : {}),
            },
          },
        }
      }),
      shipping_address_collection: { allowed_countries: ['AU'] },
      shipping_options: [{
        shipping_rate_data: {
          type: 'fixed_amount',
          display_name: 'Envío dentro de Australia',
          fixed_amount: { amount: Math.round(costoEnvio(unidades) * 100), currency: 'aud' },
        },
      }],
      phone_number_collection: { enabled: true },
      custom_text: { submit: { message: BANNER_PREVENTA } },
      metadata,
      payment_intent_data: { metadata },
      success_url: `${sitio}/bandanas/gracias?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${sitio}/bandanas/cancelado${productos.length === 1 ? `?d=${productos[0].slug}` : ''}`,
    })
    return NextResponse.json({ url: session.url })
  } catch (e) {
    console.error('[BANDANAS] checkout:', e)
    return NextResponse.json({ error: 'No pudimos abrir el pago. Intenta de nuevo.' }, { status: 500 })
  }
}
