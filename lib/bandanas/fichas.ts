// Contenido de la página del Pañuelo NOCTIVE · LATAM (90×90 cm).
// Todo el texto y las coordenadas de zoom viven aquí; las pantallas solo lo pintan.

export const PANUELO_SLUG = 'panuelo-noctive-latam'

export const PANUELO = {
  referencia: 'NTV-2026-03',
  meta: 'Carré 90×90 cm · Satín de Seda · NTV-2026-03',
  titulo: 'NOCTIVE · LATAM',
  subtitulo: 'Pañuelo Satín de Seda 90×90 cm — Edición Limitada',
  descripcion:
    'Pañuelo cuadrado de satín de seda 90×90 cm en negro azabache, crema marfil y gris topo. Presenta el logo oficial inclinado de NOCTIVE y LATAM en serif clásica orientados hacia afuera en los cuatro costados, con patrón botánico simétrico, malla hexagonal y dobladillo enrollado a mano.',
  pie: 'Carré 90×90 cm · Satín de seda 16-momme · Ref. NTV-2026-03',
  envio: 'Envío solo dentro de Australia, con tarifa fija por pedido. El costo se muestra al pagar.',
  devoluciones: 'Si lo devuelves, te reembolsamos todo el dinero. Solo pagas el envío de la devolución hasta nosotros.',
  lado_cm: 90,
  aumento_lupa: 2.8,
} as const

export type ZonaId = 'completo' | 'sup-izq' | 'sup-der' | 'centro' | 'inferior'

export interface Zona {
  id: ZonaId
  etiqueta: string
  /** transform-origin sobre la foto del rombo */
  origen: string
  escala: number
}

export const ZONAS: Zona[] = [
  { id: 'completo', etiqueta: 'Completo', origen: '50% 50%', escala: 1 },
  { id: 'sup-izq', etiqueta: 'Borde Sup. Izq.', origen: '27% 27%', escala: 2.7 },
  { id: 'sup-der', etiqueta: 'Borde Sup. Der.', origen: '73% 27%', escala: 2.7 },
  { id: 'centro', etiqueta: 'Motivo Central', origen: '50% 50%', escala: 2.2 },
  { id: 'inferior', etiqueta: 'Esquina Inferior', origen: '50% 85%', escala: 2.8 },
]

export const FIGURAS: { fig: string; zona: ZonaId; titulo: string; texto: string }[] = [
  {
    fig: 'Fig. 01',
    zona: 'sup-izq',
    titulo: 'Borde Superior Izquierdo',
    texto: 'Logo oficial NOCTIVE y serif LATAM orientados hacia el borde exterior, manteniendo lectura impecable al llevarlo doblado.',
  },
  {
    fig: 'Fig. 02',
    zona: 'sup-der',
    titulo: 'Borde Superior Derecho',
    texto: "Continuidad radial exacta de 'NOCTIVE · LATAM · NOCTIVE' con doble filete en negro azabache sobre banda crema marfil.",
  },
  {
    fig: 'Fig. 03',
    zona: 'centro',
    titulo: 'Simetría Floral y Malla Hexagonal',
    texto: 'Pétalos orgánicos en negro azabache, crema marfil y gris topo suave entrelazados con una fina trama tipo encaje hexagonal.',
  },
  {
    fig: 'Fig. 04',
    zona: 'inferior',
    titulo: 'Corazón Ornamental y Bordes Inferiores',
    texto: 'Silueta limpia de corazón en crema y negro en la punta inferior del rombo, enmarcada por ambos bordes inferiores.',
  },
]

export const PALETA: { nombre: string; hex: string; uso: string; pantone: string }[] = [
  { nombre: 'Negro Azabache', hex: '#0B0B0B', uso: 'Borde exterior, tipografía y siluetas', pantone: 'Pantone Black 6 C' },
  { nombre: 'Crema Marfil', hex: '#EFECE3', uso: 'Banda de texto y pétalos claros', pantone: 'Pantone 11-0602 TCX' },
  { nombre: 'Gris Topo Suave', hex: '#B9B3A8', uso: 'Sombras tonales de los pétalos', pantone: 'Pantone 15-4503 TCX' },
  { nombre: 'Alabastro Estudio', hex: '#F5F3EC', uso: 'Tono base de luminosidad', pantone: 'Pantone 11-0103 TCX' },
]

export const ESPECIFICACIONES: { clave: string; valor: string; detalle: string }[] = [
  { clave: 'Medidas', valor: '90.0 × 90.0 cm (35.4 × 35.4 in)', detalle: 'Formato carré clásico versátil para cuello, cabeza, muñeca o bolso.' },
  { clave: 'Material', valor: 'Satín de Seda 16-Momme', detalle: 'Caída fluida con brillo satinado sutil y tacto suave.' },
  { clave: 'Acabado de Bordes', valor: 'Dobladillo Enrollado a Mano (Roulotté)', detalle: 'Borde negro uniforme en los cuatro costados.' },
  { clave: 'Inscripción en Bordes', valor: 'NOCTIVE · LATAM · NOCTIVE', detalle: 'Logo oficial inclinado NOCTIVE y LATAM en serif clásica, orientados hacia afuera en los cuatro lados.' },
  { clave: 'Detalle de Esquina', valor: 'Corazón Ornamental', detalle: 'Remate simétrico limpio en la punta inferior.' },
  { clave: 'Cuidado de la Prenda', valor: 'Lavado en seco o a mano en agua fría', detalle: 'Lavado en seco recomendado o lavado a mano en agua fría con jabón neutro; planchar del revés a temperatura baja.' },
]
