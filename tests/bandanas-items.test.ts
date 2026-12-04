import { describe, expect, it } from 'vitest'
import { codificarItems, leerItems } from '../lib/bandanas/items'

const A = '11111111-1111-4111-8111-111111111111'
const B = '22222222-2222-4222-8222-222222222222'

describe('items de una compra de bandanas', () => {
  it('ida y vuelta con varios productos', () => {
    const items = [{ productId: A, quantity: 2, unitCents: 4000 }, { productId: B, quantity: 1, unitCents: 3000 }]
    expect(leerItems({ items: codificarItems(items) })).toEqual(items)
  })
  it('junta un mismo producto repetido y respeta el máximo', () => {
    const txt = JSON.stringify([[A, 6, 4000], [A, 7, 4000]])
    expect(leerItems({ items: txt })).toEqual([{ productId: A, quantity: 10, unitCents: 4000 }])
  })
  it('lee el formato viejo de un solo producto', () => {
    expect(leerItems({ product_id: A, quantity: '3' })).toEqual([{ productId: A, quantity: 3, unitCents: null }])
  })
  it('rechaza datos dañados', () => {
    expect(leerItems({ items: 'no es json' })).toEqual([])
    expect(leerItems({ items: JSON.stringify([['no-es-uuid', 1, 100]]) })).toEqual([])
    expect(leerItems({ items: JSON.stringify([[A, 0, 100]]) })).toEqual([])
    expect(leerItems({ items: JSON.stringify([[A, 1, -5]]) })).toEqual([])
    expect(leerItems({ product_id: A, quantity: '99' })).toEqual([])
    expect(leerItems({})).toEqual([])
    expect(leerItems(undefined)).toEqual([])
  })
})
