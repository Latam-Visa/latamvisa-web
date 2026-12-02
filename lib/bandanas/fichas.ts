// Contenido extra de la página de algunos productos (paleta, especificaciones,
// nombres de las vistas). Se busca por slug; si un producto no tiene ficha,
// su página queda como siempre.

export interface Color {
  nombre: string
  hex: string
  pantone: string
}

export interface Ficha {
  /** Nombre de cada foto, en el mismo orden que `images` del producto. */
  vistas: string[]
  categoria: string
  paleta: Color[]
  especificaciones: [string, string][]
  envio: string
  devoluciones: string
}

export const FICHAS: Record<string, Ficha> = {
  'panuelo-noctive-latam': {
    vistas: ['Vista rombo', 'Vista plana 90×90'],
    categoria: 'Accesorios · Edición limitada',
    paleta: [
      { nombre: 'Negro Azabache', hex: '#0B0B0B', pantone: 'Pantone Black 6 C' },
      { nombre: 'Crema Marfil', hex: '#EFECE3', pantone: 'Pantone 11-0602 TCX' },
      { nombre: 'Gris Topo Suave', hex: '#B9B3A8', pantone: 'Pantone 15-4503 TCX' },
    ],
    especificaciones: [
      ['Medidas', '90 × 90 cm (carré clásico)'],
      ['Material', 'Satín de seda 16-momme'],
      ['Acabado', 'Dobladillo enrollado a mano (roulotté)'],
      ['Cuidado', 'Lavado en seco o a mano en agua fría'],
    ],
    envio: 'Envío solo dentro de Australia, con tarifa fija por pedido. El costo se muestra al pagar.',
    devoluciones: 'Si lo devuelves, te reembolsamos todo el dinero. Solo pagas el envío de la devolución hasta nosotros.',
  },
}
