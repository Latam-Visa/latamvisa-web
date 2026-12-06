// Contenido de las páginas de producto con visor (pañuelos 90×90 cm).
// Todo el texto y las coordenadas de zoom viven aquí; las pantallas solo lo pintan.

export interface Zona {
  id: string
  etiqueta: string
  /** transform-origin sobre la foto que se acerca */
  origen: string
  escala: number
}

export interface Ficha {
  /** Fotos que exige la página: 2 = rombo + plana; 1 = solo plana. */
  fotos: 1 | 2
  referencia: string
  meta: string
  titulo: string
  subtitulo: string
  descripcion: string
  pie: string
  envio: string
  devoluciones: string
  lado_cm: number
  aumento_lupa: number
  zonas: Zona[]
  figuras: { fig: string; zona: string; titulo: string; texto: string }[]
  seccion1: { kicker: string; titulo: string; texto: string }
  paleta: { nombre: string; hex: string; uso: string; pantone: string }[]
  seccion2: { titulo: string; texto: string }
  especificaciones: { clave: string; valor: string; detalle: string }[]
  seccion3: { titulo: string; texto: string }
}

/* Zona definida por el punto que se quiere ver al centro (0–1) y el aumento:
   se convierte al transform-origin que deja ese punto en el medio del cuadro. */
function zona(id: string, etiqueta: string, cx: number, cy: number, escala: number): Zona {
  const o = (c: number) => {
    const k = Math.min(1 - 0.5 / escala, Math.max(0.5 / escala, c))
    return Math.round(((escala * k - 0.5) / (escala - 1)) * 1000) / 10
  }
  return { id, etiqueta, origen: `${o(cx)}% ${o(cy)}%`, escala }
}

const COMUN = {
  envio: 'Envío solo dentro de Australia, con tarifa fija por pedido. El costo se muestra al pagar.',
  devoluciones: 'Si lo devuelves, te reembolsamos todo el dinero. Solo pagas el envío de la devolución hasta nosotros.',
  lado_cm: 90,
  aumento_lupa: 2.8,
} as const

export const OBSIDIANA_SLUG = 'panuelo-noctive-latam'

const OBSIDIANA: Ficha = {
  ...COMUN,
  fotos: 2,
  referencia: 'NTV-2026-03',
  meta: 'Carré 90×90 cm · Satín de Seda · NTV-2026-03',
  titulo: 'Bandana Obsidiana',
  subtitulo: 'NOCTIVE · LATAM · Satín de Seda 90×90 cm',
  descripcion:
    'Pañuelo cuadrado de satín de seda 90×90 cm en negro azabache, crema marfil y gris topo. Presenta el logo oficial inclinado de NOCTIVE y LATAM en serif clásica orientados hacia afuera en los cuatro costados, con patrón botánico simétrico, malla hexagonal y dobladillo enrollado a mano.',
  pie: 'Carré 90×90 cm · Satín de seda 16-momme · Ref. NTV-2026-03',
  zonas: [
  { id: 'completo', etiqueta: 'Completo', origen: '50% 50%', escala: 1 },
  { id: 'sup-izq', etiqueta: 'Borde Sup. Izq.', origen: '27% 27%', escala: 2.7 },
  { id: 'sup-der', etiqueta: 'Borde Sup. Der.', origen: '73% 27%', escala: 2.7 },
  { id: 'centro', etiqueta: 'Motivo Central', origen: '50% 50%', escala: 2.2 },
  { id: 'inferior', etiqueta: 'Esquina Inferior', origen: '50% 85%', escala: 2.8 },
],
  figuras: [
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
],
  seccion1: { kicker: '01. Detalles del Diseño y Tipografía', titulo: 'Acercamientos de la Bandana', texto: 'Cada recorte muestra el estampado real de la Bandana Obsidiana. Haz clic en cualquier figura para inspeccionarla arriba en el visor.' },
  paleta: [
  { nombre: 'Negro Azabache', hex: '#0B0B0B', uso: 'Borde exterior, tipografía y siluetas', pantone: 'Pantone Black 6 C' },
  { nombre: 'Crema Marfil', hex: '#EFECE3', uso: 'Banda de texto y pétalos claros', pantone: 'Pantone 11-0602 TCX' },
  { nombre: 'Gris Topo Suave', hex: '#B9B3A8', uso: 'Sombras tonales de los pétalos', pantone: 'Pantone 15-4503 TCX' },
  { nombre: 'Alabastro Estudio', hex: '#F5F3EC', uso: 'Tono base de luminosidad', pantone: 'Pantone 11-0103 TCX' },
],
  seccion2: { titulo: 'Monocromía en Negro, Crema y Topo', texto: 'Cuatro tonos equilibrados para combinar con cualquier prenda, estampados sobre satín de seda de brillo suave.' },
  especificaciones: [
  { clave: 'Medidas', valor: '90.0 × 90.0 cm (35.4 × 35.4 in)', detalle: 'Formato carré clásico versátil para cuello, cabeza, muñeca o bolso.' },
  { clave: 'Material', valor: 'Satín de Seda 16-Momme', detalle: 'Caída fluida con brillo satinado sutil y tacto suave.' },
  { clave: 'Acabado de Bordes', valor: 'Dobladillo Enrollado a Mano (Roulotté)', detalle: 'Borde negro uniforme en los cuatro costados.' },
  { clave: 'Inscripción en Bordes', valor: 'NOCTIVE · LATAM · NOCTIVE', detalle: 'Logo oficial inclinado NOCTIVE y LATAM en serif clásica, orientados hacia afuera en los cuatro lados.' },
  { clave: 'Detalle de Esquina', valor: 'Corazón Ornamental', detalle: 'Remate simétrico limpio en la punta inferior.' },
  { clave: 'Cuidado de la Prenda', valor: 'Lavado en seco o a mano en agua fría', detalle: 'Lavado en seco recomendado o lavado a mano en agua fría con jabón neutro; planchar del revés a temperatura baja.' },
],
  seccion3: { titulo: 'Ficha Técnica de la Bandana', texto: 'Satín de seda 16-momme con dobladillo enrollado a mano. La caída es fluida y el brillo, suave y satinado.' },
}

export const BARROCA_SLUG = 'bandana-barroca'

const BARROCA: Ficha = {
  ...COMUN,
  fotos: 1,
  referencia: 'NTV-2026-04',
  meta: 'Bandanas / Edición Limitada · NTV-2026-04',
  titulo: 'Bandana Barroca',
  subtitulo: 'NOCTIVE · LATAM · Carré de Satín de Seda 90×90 cm',
  descripcion:
    'Bandana cuadrada de satín de seda 90×90 cm inspirada en la pañolería ecuestre-barroca: marco exterior en verde esmeralda profundo de brillo satinado, cadenas y borlas en oro antiguo, lazos esmeralda y flores carmesí sobre seda marfil cálida. Presenta el logo oficial de NOCTIVE y la palabra LATAM orientados hacia afuera en los cuatro costados.',
  pie: 'Carré 90×90 cm · Satín de seda 16-momme · Ref. NTV-2026-04',
  zonas: [
    { id: 'completo', etiqueta: 'Completo', origen: '50% 50%', escala: 1 },
    zona('sup-izq', 'Borde Sup. Izq.', 0.2, 0.14, 2.7),
    zona('flor', 'Flor y Hebillas', 0.5, 0.5, 2.4),
    zona('lazos', 'Lazos Esmeralda', 0.76, 0.52, 2.6),
    zona('esquina', 'Esquina y Borlas', 0.2, 0.86, 2.8),
  ],
  figuras: [
    { fig: 'Fig. 01', zona: 'sup-izq', titulo: 'Borde Esmeralda y Logo NOCTIVE', texto: 'Logo oficial NOCTIVE en verde esmeralda profundo y serif LATAM sobre banda marfil con doble filete simétrico orientados hacia afuera.' },
    { fig: 'Fig. 02', zona: 'flor', titulo: 'Medallón Central y Cadenas Doradas', texto: 'Flor carmesí central rodeada de hebillas ecuestres en oro antiguo, eslabones barrocos y cuerdas entrelazadas.' },
    { fig: 'Fig. 03', zona: 'lazos', titulo: 'Lazos en Satín Esmeralda y Cintas Carmesí', texto: 'Lazos de seda esmeralda sombreados con trazo fino de grabado, entrelazados con cintas escarlata en movimiento.' },
    { fig: 'Fig. 04', zona: 'esquina', titulo: 'Rombo de Esquina y Borlas de Oro', texto: 'Ornamento geométrico en esmeralda y oro en cada esquina, acompañado de borlas doradas y borde satinado uniforme.' },
  ],
  seccion1: { kicker: '01. Detalles del Estampado', titulo: 'Acercamientos de la Bandana', texto: 'Cada recorte muestra el estampado real de la Bandana Barroca. Haz clic en cualquier figura para inspeccionarla arriba en el visor.' },
  paleta: [
    { nombre: 'Verde Esmeralda Real', hex: '#11432F', uso: 'Borde exterior, lazos y tipografía', pantone: 'Pantone 19-5918 TCX' },
    { nombre: 'Marfil Seda Cálido', hex: '#F2F2DF', uso: 'Fondo interior y banda tipográfica', pantone: 'Pantone 11-0604 TCX' },
    { nombre: 'Oro Barroco Antiguo', hex: '#B68C44', uso: 'Cadenas, hebillas, cuerdas y borlas', pantone: 'Pantone 16-0945 TCX' },
    { nombre: 'Carmesí Escarlata', hex: '#9B1F23', uso: 'Flores centrales y cintas flotantes', pantone: 'Pantone 19-1763 TCX' },
  ],
  seccion2: { titulo: 'Esmeralda, Marfil, Oro y Carmesí', texto: 'Cuatro tonos de inspiración ecuestre-barroca, estampados sobre satín de seda de brillo suave.' },
  especificaciones: [
    { clave: 'Dimensiones', valor: '90.0 × 90.0 cm (Carré clásico)', detalle: 'Formato versátil para cuello, cabeza, muñeca o bolso.' },
    { clave: 'Tejido y Acabado', valor: 'Satín de seda 16-momme', detalle: 'Dobladillo roulotté enrollado a mano en verde esmeralda.' },
    { clave: 'Tipografía en los 4 Bordes', valor: 'NOCTIVE · LATAM · NOCTIVE', detalle: 'Orientados hacia afuera en los cuatro costados.' },
    { clave: 'Remate de Esquinas', valor: '4 rombos esmeralda y oro', detalle: 'En simetría radial.' },
    { clave: 'Cuidado', valor: 'Lavado en seco o a mano en agua fría', detalle: 'Con jabón neutro; planchar del revés a baja temperatura.' },
  ],
  seccion3: { titulo: 'Ficha Técnica de la Bandana', texto: 'Satín de seda 16-momme con dobladillo enrollado a mano. La caída es fluida y el brillo, suave y satinado.' },
}

export const FICHAS: Record<string, Ficha> = {
  [OBSIDIANA_SLUG]: OBSIDIANA,
  [BARROCA_SLUG]: BARROCA,
}
