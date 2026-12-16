// Catálogo público unificado del Universo LATAM (las 12 ramas en los 6 pilares).
// Consume PASOS, ESTADOS, ESENCIA y NUNCA de lib/universo/data.ts como fuente única de verdad.

import { ESTADOS, PASOS, type Estado } from './data'

export interface RamaDetalle {
  id: string
  index: string // '01' .. '12'
  pasoNumero: number // 1 .. 6
  pasoTitulo: string
  nombre: string
  nombreCorto: string
  estado: Estado
  estadoLabel: string
  href: string
  esPaginaNueva: boolean
  tagline: string
  descripcion: string
  imagen?: string
  acentoFondo: string // fondo editorial si no hay imagen
  whatsappTexto: string
  subtituloHero: string
  queIncluye: { titulo: string; detalle: string }[]
  checklistTitulo: string
  checklist: string[]
  notaHonesta?: string
  extraBloque?: {
    etiqueta: string
    titulo: string
    descripcion: string
    items: string[]
  }
}

const META_RAMAS: Record<
  string,
  Omit<RamaDetalle, 'id' | 'index' | 'pasoNumero' | 'pasoTitulo' | 'nombre' | 'estado' | 'estadoLabel' | 'descripcion'>
> = {
  visa: {
    nombreCorto: 'Visa',
    href: '/#servicios',
    esPaginaNueva: false,
    tagline: 'Visas a 7 países, reagendamiento USA, traducciones y portal del cliente.',
    imagen: '/sydney1.jpeg',
    acentoFondo: 'from-[#1a3309] via-[#2F4A00] to-[#0d2b0d]',
    whatsappTexto: 'Hola LATAM VISA, vengo del Universo LATAM y quiero info sobre trámites de visa.',
    subtituloHero: 'Acompañamiento claro y paso a paso para tus trámites de visa de turismo y estudio.',
    queIncluye: [],
    checklistTitulo: '',
    checklist: [],
  },
  aterriza: {
    nombreCorto: 'Aterriza',
    href: '/aterriza',
    esPaginaNueva: true,
    tagline: 'Los primeros 90 días en Australia sin improvisar: banco, TFN, celular, transporte y vivienda.',
    imagen: '/Postcards/aus.post.letterbox.webp',
    acentoFondo: 'from-[#2F4A00] via-[#3c5d05] to-[#1a3309]',
    whatsappTexto: 'Hola LATAM VISA, vengo de LATAM Aterriza y quiero ayuda con mi llegada a Australia.',
    subtituloHero: 'Llegar con un plan vale más que llegar con suerte. Todo lo esencial de tus primeros 90 días en un solo lugar.',
    queIncluye: [
      {
        titulo: 'Semana 1 · Base legal y dinero',
        detalle: 'Abrir cuenta bancaria en Australia, solicitar tu TFN (Tax File Number) y activar una SIM australiana desde el día uno.',
      },
      {
        titulo: 'Semanas 2 a 4 · Casa y movilidad',
        detalle: 'Guía real para buscar habitación sin caer en estafas, entender fianzas (bond) y activar tu tarjeta de transporte local.',
      },
      {
        titulo: 'Días 30 a 90 · Rutina y papeles al día',
        detalle: 'Activar tu seguro OSHC, registrar tu dirección, abrir Superannuation si trabajas y conectar con comunidad latina en tu ciudad.',
      },
    ],
    checklistTitulo: 'Checklist interactivo · Tus primeros 90 días',
    checklist: [
      'Activar línea móvil australiana (SIM o eSIM) apenas aterrizas',
      'Abrir cuenta bancaria australiana y verificar tu identidad con pasaporte',
      'Solicitar tu TFN en la ATO (gratis, directo en el portal oficial)',
      'Activar tu cobertura de salud (OSHC) y descargar tu tarjeta digital',
      'Sacar tu tarjeta de transporte (Go Card en Brisbane, Opal en Sydney, Myki en Melbourne)',
      'Revisar contrato e inspección presencial antes de pagar depósito (bond) por habitación',
      'Configurar tu cuenta de Superannuation antes de tu primer pago formal',
      'Armar tu presupuesto semanal en LATAM Cashflow para que el primer mes no te ahogue',
    ],
    notaHonesta: 'Esta guía es informativa y práctica para facilitar tu llegada; cada trámite oficial (TFN, banco, vivienda) lo realizas directamente con las entidades australianas.',
  },
  study: {
    nombreCorto: 'Study',
    href: '/study',
    esPaginaNueva: true,
    tagline: 'Estudio en Australia con escuelas aliadas en Brisbane, Sydney y Melbourne.',
    imagen: '/sydney1.jpeg',
    acentoFondo: 'from-[#163628] via-[#2F4A00] to-[#0d2b0d]',
    whatsappTexto: 'Hola LATAM VISA, vengo de LATAM Study y quiero cotizar un curso de estudio en Australia.',
    subtituloHero: 'Elegir bien el colegio y la ciudad te ahorra miles de dólares y meses perdidos. Cotizamos contigo con números transparentes.',
    queIncluye: [
      {
        titulo: 'Cursos de inglés (ELICOS)',
        detalle: 'Desde nivel básico hasta preparación IELTS/Cambridge, con horarios pensados para estudiar y trabajar.',
      },
      {
        titulo: 'Cursos vocacionales (VET)',
        detalle: 'Programas prácticos en negocios, cocina, carpintería, liderazgo, IT y más, con pagos por cuotas.',
      },
      {
        titulo: 'Cotización transparente con todo incluido',
        detalle: 'Matrícula real del CoE, seguro OSHC, tarifa de visa vigente y plan de cuotas sin letra pequeña.',
      },
    ],
    checklistTitulo: 'Lo que revisamos contigo antes de elegir colegio',
    checklist: [
      'Definir tu objetivo real: mejorar inglés, cambiar de carrera o extender tu estadía con plan',
      'Comparar Brisbane, Sydney y Melbourne en costo de vida, clima y oferta de colegios',
      'Revisar el desglose real: matrícula, materiales, inscripción, OSHC y tarifa de visa',
      'Verificar horarios de clase compatibles con tu jornada laboral',
      'Confirmar fechas de inicio (intakes) y plan de pagos por cuotas antes de matricularte',
    ],
    notaHonesta: 'LATAM VISA es una consultora de viajes y educación. No somos agentes migratorios registrados ni garantizamos la aprobación de visas.',
  },
  english: {
    nombreCorto: 'English',
    href: '/english',
    esPaginaNueva: true,
    tagline: 'Dominar el inglés es el requisito número uno: te abre las puertas a mejores trabajos y negocios.',
    acentoFondo: 'from-[#102e26] via-[#1f4d3f] to-[#0c211b]',
    whatsappTexto: 'Hola LATAM VISA, vengo de LATAM English y quiero información sobre programas y rutas de inglés.',
    subtituloHero: 'Sin idioma no hay buen trabajo, no hay negocio y no hay voz. El inglés es la llave que multiplica todo lo que haces en Australia.',
    queIncluye: [
      {
        titulo: 'Diagnóstico honesto de tu nivel',
        detalle: 'Identificamos si estás en fase de supervivencia, conversación diaria o listo para inglés profesional y exámenes.',
      },
      {
        titulo: 'Inglés real para trabajar y vivir',
        detalle: 'Vocabulario de entrevistas, hospitalidad, oficinas, acento australiano y confianza para hablar sin pena.',
      },
      {
        titulo: 'Ruta hacia IELTS / PTE / Cambridge',
        detalle: 'Estrategia clara de estudio y escuelas enfocadas en resultados cuando necesitas certificar tu nivel.',
      },
    ],
    checklistTitulo: 'Hábitos de alto impacto para acelerar tu inglés',
    checklist: [
      'Cambiar el idioma de tu celular, computador y series a inglés (con subtítulos en inglés)',
      'Practicar 20 minutos diarios hablando en voz alta sobre tu día o tu trabajo',
      'Salir de la burbuja de solo español al menos 3 espacios a la semana (eventos, deporte, trabajo)',
      'Preparar y ensayar tus respuestas de entrevista laboral en inglés antes de postular',
      'Medir tu progreso cada 8 semanas con un simulacro real de listening y speaking',
    ],
  },
  staffing: {
    nombreCorto: 'Staffing',
    href: '/staffing',
    esPaginaNueva: true,
    tagline: 'Conexión con turnos en retail de lujo, hospitalidad y eventos que valoran el talento latino.',
    acentoFondo: 'from-[#2c2512] via-[#4a3c16] to-[#1a160b]',
    whatsappTexto: 'Hola LATAM VISA, vengo de LATAM Staffing y quiero postular mi perfil para turnos y eventos.',
    subtituloHero: 'Actitud impecable, presentación, puntualidad y buen inglés para abrirte paso en marcas y eventos de alto nivel.',
    queIncluye: [
      {
        titulo: 'Turnos en eventos y marcas premium',
        detalle: 'Oportunidades puntuales y recurrentes en hospitalidad, activaciones de marca y retail de alto estándar.',
      },
      {
        titulo: 'Perfil verificado y preparación',
        detalle: 'Te orientamos sobre certificados requeridos en Australia (como RSA) y protocolo de atención.',
      },
      {
        titulo: 'Comunidad seria y cumplida',
        detalle: 'Cada latino que cumple deja la puerta abierta para el siguiente. Aquí cuidamos el estándar.',
      },
    ],
    checklistTitulo: 'Requisitos base para activar tu perfil en Staffing',
    checklist: [
      'Tener permiso legal de trabajo vigente en Australia (y conocer tu límite de horas)',
      'Contar con inglés conversacional fluido para atender clientes directamente',
      'Tener RSA vigente (Responsible Service of Alcohol) si aplicas a eventos u hospitalidad',
      'Contar con TFN o ABN activo según el tipo de turno',
      'Disponibilidad puntual y código de vestimenta sobrio para eventos',
    ],
    notaHonesta: 'LATAM Staffing conecta perfiles con oportunidades disponibles, pero no prometemos ni garantizamos empleo ni un mínimo de horas semanales.',
  },
  camello: {
    nombreCorto: 'Camello',
    href: '/camello',
    esPaginaNueva: true,
    tagline: 'De trabajo inicial a una carrera real: hoja de vida australiana, entrevistas y empuje honesto.',
    acentoFondo: 'from-[#28330c] via-[#3f5212] to-[#172107]',
    whatsappTexto: 'Hola LATAM VISA, vengo de LATAM Camello y quiero mejorar mi CV y estrategia para buscar mejor trabajo en Australia.',
    subtituloHero: 'El cleaning y la cocina pueden ser el comienzo, nunca el destino. Vinimos con carreras, cabeza y empuje: toca demostrarlo.',
    queIncluye: [
      {
        titulo: 'Hoja de vida estilo australiano',
        detalle: 'Sin foto, sin relleno, enfocada en logros y palabras clave que pasan los filtros de Seek, Indeed y LinkedIn.',
      },
      {
        titulo: 'Preparación de entrevistas reales',
        detalle: 'Cómo responder preguntas conductuales (método STAR), contar tu experiencia de Latinoamérica con seguridad y negociar.',
      },
      {
        titulo: 'Estrategia para salir del trabajo básico',
        detalle: 'Cómo usar networking local, certificaciones cortas y LinkedIn para dar el salto a tu industria.',
      },
    ],
    checklistTitulo: 'Ruta práctica para mejorar tu camello en Australia',
    checklist: [
      'Adaptar tu CV al formato australiano (máximo 2 páginas, sin foto, logros medibles)',
      'Optimizar tu perfil de LinkedIn en inglés con título claro y ubicación en tu ciudad de Australia',
      'Aplicar con cartas cortas personalizadas (Cover Letter) en lugar de enviar 100 CVs genéricos',
      'Preparar 5 historias de logros reales en inglés para entrevistas (método STAR)',
      'Agendar al menos 2 conversaciones semanales con personas que ya trabajan en tu área',
    ],
    extraBloque: {
      etiqueta: 'PRÓXIMAMENTE · IDEA DE KATE',
      titulo: 'Blog: mis experiencias en Australia',
      descripcion: 'Historias sin filtro de Cristian en Australia: los primeros trabajos, los choques con el idioma, los errores que costaron plata y cómo dar el salto a construir algo propio.',
      items: [
        'Cómo sobrevivir los primeros meses sin perder el norte ni la cabeza',
        'Del trabajo operativo a armar proyectos y negocios reales en Australia',
        'Errores comunes con el inglés, la plata y los papeles (para que no los repitas)',
      ],
    },
    notaHonesta: 'Damos estructura, herramientas y preparación real. No somos bolsa de empleo ni prometemos trabajos garantizados.',
  },
  labs: {
    nombreCorto: 'Labs',
    href: '/lab',
    esPaginaNueva: false,
    tagline: 'Guías cortas y sistemas reales: campañas en Meta, marca, páginas web, IA y negocio en Australia.',
    acentoFondo: 'from-[#1a1142] via-[#2c1b6e] to-[#120b2e]',
    whatsappTexto: 'Hola LATAM VISA, vengo de LATAM Labs y quiero saber más de las guías para emprender.',
    subtituloHero: 'Crear, no solo trabajar. Sistemas probados para lanzar tu marca, tus campañas y tu negocio.',
    queIncluye: [],
    checklistTitulo: '',
    checklist: [],
  },
  cashflow: {
    nombreCorto: 'Cashflow',
    href: '/finanzas',
    esPaginaNueva: false,
    tagline: 'Tu plata semana a semana: radiografía de extractos, fugas, deudas bajo control y plan de ahorro.',
    acentoFondo: 'from-[#1b3618] via-[#2F4A00] to-[#0f2410]',
    whatsappTexto: 'Hola LATAM VISA, vengo de LATAM Cashflow y quiero acceso a la herramienta de finanzas.',
    subtituloHero: 'Claridad total sobre cuánto facturas, cuánto gastas, dónde se escapa la plata y cómo salir de deudas.',
    queIncluye: [],
    checklistTitulo: '',
    checklist: [],
  },
  fit: {
    nombreCorto: 'Fit',
    href: '/fit',
    esPaginaNueva: true,
    tagline: 'Ejercicio, disciplina y salud mental: cuerpo fuerte y mente clara lejos de casa.',
    acentoFondo: 'from-[#2e1627] via-[#4a203e] to-[#1a0c16]',
    whatsappTexto: 'Hola LATAM VISA, vengo de LATAM Fit y quiero sumarme a la comunidad de entrenamiento y hábitos.',
    subtituloHero: 'Migrar exige aguante físico y mental. Entrenar, dormir bien y rodearte de gente con disciplina también es parte de triunfar.',
    queIncluye: [
      {
        titulo: 'Disciplina que se nota en todo',
        detalle: 'Entrenar temprano, cumplir tu palabra contigo mismo y bajar el estrés que trae empezar de cero en otro país.',
      },
      {
        titulo: 'Comunidad activa en Australia',
        detalle: 'Encuentros de running, entrenamiento al aire libre y retos mensuales entre latinos que se exigen más.',
      },
      {
        titulo: 'Salud mental sin tabúes',
        detalle: 'Hábitos sostenibles, nutrición práctica con presupuesto de estudiante y red de apoyo real lejos de la familia.',
      },
    ],
    checklistTitulo: 'Base semanal LATAM Fit',
    checklist: [
      'Agendar mínimo 3 a 4 bloques de entrenamiento a la semana como citas innegociables',
      'Caminar al menos 8.000 pasos diarios (aprovecha los parques y senderos de Australia)',
      'Preparar comidas base los domingos para comer bien y dejar de botar plata en delivery',
      'Cuidar tus horas de sueño aunque trabajes turnos pesados',
      'Entrenar acompañado al menos una vez a la semana para sostener la constancia',
    ],
  },
  merch: {
    nombreCorto: 'Merch',
    href: '/bandanas',
    esPaginaNueva: false,
    tagline: 'Prendas y bandanas latinas con diseño propio (colección NOCTIVE) para llevar tu bandera con orgullo.',
    imagen: '/bandanas/raices-rombo.jpg',
    acentoFondo: 'from-[#242424] via-[#1c2b07] to-[#111111]',
    whatsappTexto: 'Hola LATAM VISA, vengo de LATAM Merch y quiero información sobre las bandanas y prendas.',
    subtituloHero: 'Nuestra cultura no se esconde, se presume.',
    queIncluye: [],
    checklistTitulo: '',
    checklist: [],
  },
  travel: {
    nombreCorto: 'Travel',
    href: '/viajes',
    esPaginaNueva: false,
    tagline: 'Viajes a casa con escala en Europa ("Dos Vacaciones") y postales físicas para tu familia.',
    imagen: '/viajes/amanecer-barcelona-poster.jpg',
    acentoFondo: 'from-[#0d2a4d] via-[#1C7AE5] to-[#081b33]',
    whatsappTexto: 'Hola LATAM VISA, vengo de LATAM Travel y quiero cotizar mi viaje.',
    subtituloHero: 'La familia siempre cerca. Vuelve a casa convirtiendo tu escala en un viaje por Europa.',
    queIncluye: [],
    checklistTitulo: '',
    checklist: [],
  },
  volunteers: {
    nombreCorto: 'Volunteers',
    href: '/voluntariados',
    esPaginaNueva: false,
    tagline: 'Voluntariados en Asia y proyectos con propósito que te transforman como persona.',
    imagen: '/Francia/IMG_5598.jpg',
    acentoFondo: 'from-[#13333d] via-[#1f5566] to-[#0a1d24]',
    whatsappTexto: 'Hola LATAM VISA, vengo de LATAM Volunteers y quiero saber sobre voluntariados.',
    subtituloHero: 'Viajar con sentido, ayudar de verdad y volver distinto.',
    queIncluye: [],
    checklistTitulo: '',
    checklist: [],
  },
}

export const RAMAS_UNIVERSO: RamaDetalle[] = (() => {
  const resultado: RamaDetalle[] = []
  let contador = 0
  for (const paso of PASOS) {
    for (const rama of paso.ramas) {
      contador += 1
      const meta = META_RAMAS[rama.id]
      if (!meta) continue
      resultado.push({
        id: rama.id,
        index: String(contador).padStart(2, '0'),
        pasoNumero: paso.n,
        pasoTitulo: paso.es,
        nombre: rama.nombre,
        estado: rama.estado,
        estadoLabel: ESTADOS[rama.estado].es,
        descripcion: rama.es,
        ...meta,
      })
    }
  }
  return resultado
})()

export function obtenerRamaPorId(id: string): RamaDetalle | undefined {
  return RAMAS_UNIVERSO.find((r) => r.id === id)
}

export function obtenerVecinosRama(id: string): { anterior: RamaDetalle; siguiente: RamaDetalle } | null {
  const idx = RAMAS_UNIVERSO.findIndex((r) => r.id === id)
  if (idx === -1) return null
  const anterior = RAMAS_UNIVERSO[(idx - 1 + RAMAS_UNIVERSO.length) % RAMAS_UNIVERSO.length]
  const siguiente = RAMAS_UNIVERSO[(idx + 1) % RAMAS_UNIVERSO.length]
  return { anterior, siguiente }
}
