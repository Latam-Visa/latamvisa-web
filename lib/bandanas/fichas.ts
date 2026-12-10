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
  envio: 'Envío solo dentro de Australia por Australia Post. El costo depende del tamaño del pedido (desde $12.05 AUD) y se muestra en el carrito antes de pagar.',
  devoluciones: 'Si lo devuelves, te reembolsamos todo el dinero. Solo pagas el envío de la devolución hasta nosotros.',
  lado_cm: 90,
  aumento_lupa: 2.8,
} as const

export const OBSIDIANA_SLUG = 'panuelo-noctive-latam'

const OBSIDIANA: Ficha = {
  ...COMUN,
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

export const RAICES_SLUG = 'bandana-raices'

const RAICES: Ficha = {
  ...COMUN,
  referencia: 'NTV-2026-06',
  meta: 'Bandanas / Edición Artista · NTV-2026-06',
  titulo: 'Bandana Raíces',
  subtitulo: 'NOCTIVE · LATINOAMÉRICA · Carré Edición Artista en Satín de Seda 90×90 cm',
  descripcion:
    'Bandana cuadrada de satín de seda 90×90 cm de inspiración folk-editorial contemporánea: medallón circular carmesí con la firma curva NOCTIVE · LATINOAMÉRICA en coral suave abrazando cuatro espíritus alados y un corazón brillante, rodeado de flores silvestres, libélulas, abejas doradas, vasijas cerámicas estrelladas y borde en dientes de sierra coral y bermellón.',
  pie: 'Carré 90×90 cm · Satín de seda 16-momme · Ref. NTV-2026-06',
  zonas: [
    { id: 'completo', etiqueta: 'Completo', origen: '50% 50%', escala: 1 },
    { id: 'firma', etiqueta: 'Firma Curva', origen: '55% 36%', escala: 2.7 },
    { id: 'corazon', etiqueta: 'Corazón y Espíritus', origen: '50% 50%', escala: 2.8 },
    { id: 'libelula', etiqueta: 'Libélula y Flores', origen: '66% 34%', escala: 2.7 },
    { id: 'vasija', etiqueta: 'Vasija y Zigzag', origen: '50% 16%', escala: 2.8 },
  ],
  figuras: [
    { fig: 'Fig. 01', zona: 'firma', titulo: 'Anillo Carmesí y Firma Curva NOCTIVE · LATINOAMÉRICA', texto: 'Logo oficial inclinado NOCTIVE y palabra LATINOAMÉRICA curvados en rosa coral suave con punto dorado directamente dentro del medallón circular.' },
    { fig: 'Fig. 02', zona: 'corazon', titulo: 'Ronda de Espíritus Alados y Corazón Central', texto: 'Sol dorado, ave blanca, espíritu cornado y figura alada enlazados alrededor del corazón bermellón radiante en el eje del pañuelo.' },
    { fig: 'Fig. 03', zona: 'libelula', titulo: 'Libélula Coral y Flora Silvestre Naranja', texto: 'Ilustración de acabado gouache con libélula simétrica, amapolas naranjas y brotes marigold sobre fondo crema papel.' },
    { fig: 'Fig. 04', zona: 'vasija', titulo: 'Vasija Folk Estrellada y Borde Dientes de Sierra', texto: 'Vasija cerámica roja con estrellas doradas, margarita de esquina y borde geométrico en dientes de sierra coral y bermellón.' },
  ],
  seccion1: { kicker: '01. Detalles del Estampado', titulo: 'Acercamientos de la Bandana', texto: 'Cada recorte muestra el estampado real de la Bandana Raíces. Haz clic en cualquier figura para inspeccionarla arriba en el visor.' },
  paleta: [
    { nombre: 'Rojo Carmesí Folk', hex: '#B92419', uso: 'Medallón central, vasijas y dientes de sierra', pantone: 'Pantone 18-1660 TCX' },
    { nombre: 'Rosa Coral Suave', hex: '#F4928C', uso: 'Borde exterior, firma curva y alas', pantone: 'Pantone 15-1626 TCX' },
    { nombre: 'Crema Papel Cálido', hex: '#F7F3E8', uso: 'Campo botánico y margaritas de esquina', pantone: 'Pantone 11-0602 TCX' },
    { nombre: 'Amarillo Sol Marigold', hex: '#F2B62D', uso: 'Sol central, abejas, flores y estrellas', pantone: 'Pantone 14-0957 TCX' },
  ],
  seccion2: { titulo: 'Carmesí, Coral, Crema y Marigold', texto: 'Cuatro tonos de inspiración folk, estampados sobre satín de seda de brillo suave.' },
  especificaciones: [
    { clave: 'Dimensiones', valor: '90.0 × 90.0 cm (Carré clásico)', detalle: 'Formato versátil para cuello, cabeza, muñeca o bolso.' },
    { clave: 'Tejido y Acabado', valor: 'Satín de seda 16-momme', detalle: 'Dobladillo roulotté enrollado a mano en rosa coral.' },
    { clave: 'Firma en Medallón Circular', valor: 'NOCTIVE · LATINOAMÉRICA', detalle: 'En doble arco curvo coral con estrellas doradas.' },
    { clave: 'Enmarcado Exterior', valor: 'Borde coral con dientes de sierra', detalle: 'Y cuatro margaritas en las esquinas.' },
    { clave: 'Cuidado', valor: 'Lavado en seco o a mano en agua fría', detalle: 'Con jabón neutro; planchar del revés a baja temperatura.' },
  ],
  seccion3: { titulo: 'Ficha Técnica de la Bandana', texto: 'Satín de seda 16-momme con dobladillo enrollado a mano. La caída es fluida y el brillo, suave y satinado.' },
}

export const SOL_SLUG = 'bandana-sol'

const SOL: Ficha = {
  ...COMUN,
  referencia: 'NTV-2026-08',
  meta: 'Bandanas / Edición Artista · NTV-2026-08',
  titulo: 'Bandana Sol',
  subtitulo: 'NOCTIVE · LATINOAMÉRICA · Carré Edición Artista en Satín de Seda 90×90 cm',
  descripcion:
    'Bandana cuadrada de satín de seda 90×90 cm pintada en delicada acuarela botánica: campo azul cielo luminoso con ramos flotantes de girasoles amarillo mantequilla, margaritas silvestres y espigas doradas de trigo, enmarcado por un ribete azul cerúleo, banda crema limón con LATINOAMÉRICA en los cuatro bordes y el logo oficial NOCTIVE en amarillo pastel.',
  pie: 'Carré 90×90 cm · Satín de seda 16-momme · Ref. NTV-2026-08',
  zonas: [
    { id: 'completo', etiqueta: 'Completo', origen: '50% 50%', escala: 1 },
    { id: 'firma', etiqueta: 'Firma y Borde', origen: '29% 70%', escala: 2.7 },
    { id: 'central', etiqueta: 'Ramo Central', origen: '50% 50%', escala: 2.5 },
    { id: 'esquina', etiqueta: 'Ramo de Esquina', origen: '50% 22%', escala: 2.6 },
    { id: 'superior', etiqueta: 'Simetría Superior', origen: '70% 29%', escala: 2.7 },
  ],
  figuras: [
    { fig: 'Fig. 01', zona: 'firma', titulo: 'Logo NOCTIVE en Crema Solar y Borde LATINOAMÉRICA', texto: 'Logo oficial NOCTIVE en amarillo pastel y la palabra LATINOAMÉRICA en azul cerúleo sobre la banda crema limón del perímetro.' },
    { fig: 'Fig. 02', zona: 'central', titulo: 'Ramo Central de Girasoles y Espigas de Trigo', texto: 'Girasoles amarillo mantequilla, margaritas silvestres y espigas doradas de trigo pintados en acuarela etérea sobre el cielo azul.' },
    { fig: 'Fig. 03', zona: 'esquina', titulo: 'Ramo Botánico de Esquina y Hojas Salvia', texto: 'Ramos flotantes en las esquinas con hojas verde salvia, brotes y espigas que llenan el campo con simetría radial.' },
    { fig: 'Fig. 04', zona: 'superior', titulo: 'Borde Superior Careado Hacia Afuera', texto: 'Banda superior con LATINOAMÉRICA y el logo NOCTIVE orientados hacia afuera, en simetría con los otros tres costados.' },
  ],
  seccion1: { kicker: '01. Detalles del Estampado', titulo: 'Acercamientos de la Bandana', texto: 'Cada recorte muestra el estampado real de la Bandana Sol. Haz clic en cualquier figura para inspeccionarla arriba en el visor.' },
  paleta: [
    { nombre: 'Azul Cielo Luminoso', hex: '#42A4EB', uso: 'Campo principal y atmósfera botánica', pantone: 'Pantone 15-4030 TCX' },
    { nombre: 'Amarillo Mantequilla', hex: '#F3EFA8', uso: 'Banda perimetral, pétalos claros y logo NOCTIVE', pantone: 'Pantone 12-0626 TCX' },
    { nombre: 'Azul Cerúleo Profundo', hex: '#2B7CD6', uso: 'Ribete exterior y tipografía LATINOAMÉRICA', pantone: 'Pantone 17-4041 TCX' },
    { nombre: 'Oro Trigo Solar', hex: '#E6B84C', uso: 'Espigas de trigo y centros cálidos de girasol', pantone: 'Pantone 14-0941 TCX' },
  ],
  seccion2: { titulo: 'Cielo, Mantequilla, Cerúleo y Trigo', texto: 'Cuatro tonos de acuarela botánica, estampados sobre satín de seda de brillo suave.' },
  especificaciones: [
    { clave: 'Dimensiones', valor: '90.0 × 90.0 cm (Carré clásico)', detalle: 'Formato versátil para cuello, cabeza, muñeca o bolso.' },
    { clave: 'Tejido y Acabado', valor: 'Satín de seda 16-momme', detalle: 'Dobladillo roulotté enrollado a mano en azul cerúleo.' },
    { clave: 'Firma en Bordes y Ejes', valor: 'LATINOAMÉRICA · NOCTIVE', detalle: 'LATINOAMÉRICA en los 4 bordes amarillo mantequilla y logo oficial NOCTIVE en doble eje.' },
    { clave: 'Composición Botánica', valor: 'Acuarela de girasoles, margaritas y trigo', detalle: 'Etérea, sobre cielo azul.' },
    { clave: 'Cuidado', valor: 'Lavado en seco o a mano en agua fría', detalle: 'Con jabón neutro; planchar del revés a baja temperatura.' },
  ],
  seccion3: { titulo: 'Ficha Técnica de la Bandana', texto: 'Satín de seda 16-momme con dobladillo enrollado a mano. La caída es fluida y el brillo, suave y satinado.' },
}

export const SABROSURA_SLUG = 'bandana-sabrosura'

const SABROSURA: Ficha = {
  ...COMUN,
  referencia: 'NTV-2026-09',
  meta: 'Bandanas / Edición Beach Club · NTV-2026-09',
  titulo: 'Bandana Sabrosura',
  subtitulo: 'SABROSURA · NOCTIVE · Carré Gráfico en Satín de Seda 90×90 cm',
  descripcion:
    'Bandana cuadrada de satín de seda 90×90 cm de estética beach-club hipnótica en naranja solar vibrante: 12 filas compactas y ultra-pesadas de la palabra SABROSURA en degradado térmico desde bruma naranja quemado arriba hasta terracota carmesí profundo abajo, rematada con la firma editorial NOCTIVE · LATINOAMÉRICA al pie.',
  pie: 'Carré 90×90 cm · Satín de seda 16-momme · Ref. NTV-2026-09',
  zonas: [
    { id: 'completo', etiqueta: 'Completo', origen: '50% 50%', escala: 1 },
    { id: 'bruma', etiqueta: 'Bruma Superior', origen: '66% 32%', escala: 2.5 },
    { id: 'ritmo', etiqueta: 'Ritmo Central', origen: '50% 50%', escala: 2.5 },
    { id: 'terracota', etiqueta: 'Terracota 100%', origen: '36% 64%', escala: 2.6 },
    { id: 'firma', etiqueta: 'Firma NOCTIVE', origen: '29% 71%', escala: 3.1 },
  ],
  figuras: [
    { fig: 'Fig. 01', zona: 'bruma', titulo: 'Filas Superiores en Bruma Solar Suave', texto: 'Las primeras filas de SABROSURA emergen en un naranja quemado translúcido, como una bruma de calor sobre el fondo solar.' },
    { fig: 'Fig. 02', zona: 'ritmo', titulo: 'Monolito Cinético SABROSURA en 12 Filas', texto: 'Doce filas compactas y ultra-pesadas de la palabra SABROSURA crean un ritmo hipnótico que cubre todo el pañuelo.' },
    { fig: 'Fig. 03', zona: 'terracota', titulo: 'Contraste Máximo en Terracota Carmesí', texto: 'Hacia abajo el degradado térmico se cierra en terracota carmesí profundo, con el máximo contraste sobre el naranja.' },
    { fig: 'Fig. 04', zona: 'firma', titulo: 'Firma Couture NOCTIVE · LATINOAMÉRICA', texto: 'Sello editorial NOCTIVE · LATINOAMÉRICA en terracota carmesí, en el margen inferior del pañuelo.' },
  ],
  seccion1: { kicker: '01. Detalles del Estampado', titulo: 'Acercamientos de la Bandana', texto: 'Cada recorte muestra el estampado real de la Bandana Sabrosura. Haz clic en cualquier figura para inspeccionarla arriba en el visor.' },
  paleta: [
    { nombre: 'Naranja Solar Vivo', hex: '#F85A10', uso: 'Fondo superior luminoso y márgenes abiertos', pantone: 'Pantone 16-1356 TCX' },
    { nombre: 'Mandarina Atardecer', hex: '#EC4506', uso: 'Fondo inferior cálido y base del degradado', pantone: 'Pantone 17-1463 TCX' },
    { nombre: 'Terracota Bruma', hex: '#B83309', uso: 'Filas superiores en transición térmica suave', pantone: 'Pantone 18-1449 TCX' },
    { nombre: 'Terracota Carmesí', hex: '#6D1102', uso: 'Filas inferiores 100% y firma NOCTIVE', pantone: 'Pantone 19-1536 TCX' },
  ],
  seccion2: { titulo: 'Solar, Mandarina y Terracota', texto: 'Cuatro tonos de un degradado térmico, estampados sobre satín de seda de brillo suave.' },
  especificaciones: [
    { clave: 'Dimensiones', valor: '90.0 × 90.0 cm (Carré clásico)', detalle: 'Formato versátil para cuello, cabeza, muñeca o bolso.' },
    { clave: 'Tejido y Acabado', valor: 'Satín de seda 16-momme', detalle: 'Dobladillo roulotté enrollado a mano en naranja solar.' },
    { clave: 'Bloque Tipográfico', valor: '12 filas continuas de SABROSURA', detalle: 'En degradado térmico de naranja quemado a terracota.' },
    { clave: 'Firma de Marca', valor: 'NOCTIVE · LATINOAMÉRICA', detalle: 'Sello editorial en el margen inferior.' },
    { clave: 'Cuidado', valor: 'Lavado en seco o a mano en agua fría', detalle: 'Con jabón neutro; planchar del revés a baja temperatura.' },
  ],
  seccion3: { titulo: 'Ficha Técnica de la Bandana', texto: 'Satín de seda 16-momme con dobladillo enrollado a mano. La caída es fluida y el brillo, suave y satinado.' },
}

export const TURQUESA_SLUG = 'bandana-turquesa'

const TURQUESA: Ficha = {
  ...COMUN,
  referencia: 'NTV-2026-10',
  meta: 'Bandanas / Edición Toile · NTV-2026-10',
  titulo: 'Bandana Turquesa',
  subtitulo: 'NOCTIVE · LATINOAMÉRICA · Carré Toile en Satín de Seda 90×90 cm',
  descripcion:
    'Bandana cuadrada de satín de seda 90×90 cm en estilo toile-de-jouy grabado fino en turquesa petróleo sobre seda crema champaña: borde sólido petróleo con firma sutil NOCTIVE · LATINOAMÉRICA en las cuatro caras, cenefa geométrica de grecas entrelazadas, medallón circular ornamental al centro, águilas en vuelo, escenas pastorales, montañas y nudos infinitos.',
  pie: 'Carré 90×90 cm · Satín de seda 16-momme · Ref. NTV-2026-10',
  zonas: [
    { id: 'completo', etiqueta: 'Completo', origen: '50% 50%', escala: 1 },
    { id: 'medallon', etiqueta: 'Medallón Central', origen: '50% 50%', escala: 2.6 },
    { id: 'aguilas', etiqueta: 'Águilas Grabadas', origen: '43% 36%', escala: 2.5 },
    { id: 'pastoral', etiqueta: 'Escena Pastoral', origen: '54% 82%', escala: 2.5 },
    { id: 'firma', etiqueta: 'Borde y Firma', origen: '50% 96%', escala: 2.7 },
  ],
  figuras: [
    { fig: 'Fig. 01', zona: 'medallon', titulo: 'Medallón Circular de Grecas y Nudo Ornamental', texto: 'Medallón circular de grecas entrelazadas con un nudo ornamental en el centro, grabado en turquesa sobre crema champaña.' },
    { fig: 'Fig. 02', zona: 'aguilas', titulo: 'Águilas en Vuelo al Grabado Fino Turquesa', texto: 'Águilas con plumaje en trazo fino de grabado, en vuelo alrededor del medallón central.' },
    { fig: 'Fig. 03', zona: 'pastoral', titulo: 'Rebaños, Montañas y Nudos Infinitos', texto: 'Escenas pastorales con rebaños y montañas, acompañadas de nudos infinitos que llenan el campo.' },
    { fig: 'Fig. 04', zona: 'firma', titulo: 'Firma Sutil NOCTIVE · LATINOAMÉRICA en Borde Petróleo', texto: 'Firma en marfil champaña sobre el borde petróleo, repetida en las cuatro caras del pañuelo.' },
  ],
  seccion1: { kicker: '01. Detalles del Estampado', titulo: 'Acercamientos de la Bandana', texto: 'Cada recorte muestra el estampado real de la Bandana Turquesa. Haz clic en cualquier figura para inspeccionarla arriba en el visor.' },
  paleta: [
    { nombre: 'Turquesa Petróleo', hex: '#247C90', uso: 'Borde exterior sólido, filetes y acentos del medallón', pantone: 'Pantone 18-4728 TCX' },
    { nombre: 'Seda Crema Champaña', hex: '#EFE5D8', uso: 'Campo principal luminoso y firma sutil en el borde', pantone: 'Pantone 11-0606 TCX' },
    { nombre: 'Aguamarina Grabado', hex: '#5DA4B3', uso: 'Tramas finas de águilas, montañas, grecas y rebaños', pantone: 'Pantone 15-4717 TCX' },
    { nombre: 'Petróleo Profundo', hex: '#175969', uso: 'Contornos nítidos de plumaje, grecas y nudos infinitos', pantone: 'Pantone 19-4526 TCX' },
  ],
  seccion2: { titulo: 'Turquesa, Champaña y Petróleo', texto: 'Cuatro tonos de grabado toile, estampados sobre satín de seda de brillo suave.' },
  especificaciones: [
    { clave: 'Dimensiones', valor: '90.0 × 90.0 cm (Carré clásico)', detalle: 'Formato versátil para cuello, cabeza, muñeca o bolso.' },
    { clave: 'Tejido y Acabado', valor: 'Satín de seda 16-momme', detalle: 'Dobladillo roulotté enrollado a mano en turquesa petróleo.' },
    { clave: 'Firma de Marca Sutil', valor: 'NOCTIVE · LATINOAMÉRICA', detalle: 'En marfil champaña sobre las cuatro caras del borde petróleo.' },
    { clave: 'Enmarcado y Centro', valor: 'Grecas entrelazadas y medallón', detalle: 'Cenefa de grecas y medallón circular ornamental.' },
    { clave: 'Cuidado', valor: 'Lavado en seco o a mano en agua fría', detalle: 'Con jabón neutro; planchar del revés a baja temperatura.' },
  ],
  seccion3: { titulo: 'Ficha Técnica de la Bandana', texto: 'Satín de seda 16-momme con dobladillo enrollado a mano. La caída es fluida y el brillo, suave y satinado.' },
}

export const FICHAS: Record<string, Ficha> = {
  [OBSIDIANA_SLUG]: OBSIDIANA,
  [BARROCA_SLUG]: BARROCA,
  [RAICES_SLUG]: RAICES,
  [SOL_SLUG]: SOL,
  [SABROSURA_SLUG]: SABROSURA,
  [TURQUESA_SLUG]: TURQUESA,
}
