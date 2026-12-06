export type IconoPaso =
  | 'oido' | 'lupa' | 'mapa' | 'precio' | 'documento' | 'base'
  | 'codigo' | 'prueba' | 'mensaje' | 'imagen' | 'campana' | 'grafica'

export interface Fase {
  id: string
  nombre: string
  resumen: string
}

export interface Paso {
  numero: number
  fase: string
  titulo: string
  icono: IconoPaso
  queHicimos: string
  porQueImporta?: string
  checklist?: string[]
  ojo?: string
}

export interface Guia {
  slug: string
  titulo: string
  subtitulo: string
  lectura: string
  nivel: string
  fases: Fase[]
  pasos: Paso[]
  errores: string[]
}

export const guias: Guia[] = [
  {
    slug: 'de-idea-a-campana',
    titulo: 'De una idea a una campaña en Meta',
    subtitulo:
      'Cómo agregamos un servicio nuevo al negocio en un fin de semana: investigar, ponerle precio, construir la página de pago y salir a venderlo.',
    lectura: '8 min',
    nivel: 'Principiante',
    fases: [
      { id: 'detectar', nombre: 'Detectar y validar', resumen: 'Escucha a tus clientes e investiga a fondo antes de prometer nada.' },
      { id: 'disenar', nombre: 'Diseñar el servicio', resumen: 'Define qué haces tú, cuánto cobras y qué reglas pones por escrito.' },
      { id: 'construir', nombre: 'Construir', resumen: 'Primero los datos, después la página, y pruébala como si fueras el cliente.' },
      { id: 'comunicar', nombre: 'Comunicar', resumen: 'Cuéntalo como en persona y diseña piezas que se entiendan en 2 segundos.' },
      { id: 'lanzar', nombre: 'Lanzar y medir', resumen: 'Sal con un presupuesto fijo y decide con números a los 3 días.' },
    ],
    pasos: [
      {
        numero: 1,
        fase: 'detectar',
        titulo: 'Escucha lo que piden tus clientes',
        icono: 'oido',
        queHicimos:
          'Notamos que muchos clientes tenían la cita de su visa de EE. UU. para dentro de uno o dos años, y lo que más querían era que fuera antes.',
        porQueImporta: 'Los mejores servicios nuevos resuelven algo que tus clientes ya te están pidiendo.',
        checklist: [
          'Anota las preguntas que más se repiten',
          'Identifica qué los estresa',
          'Pregúntate: ¿esto lo resuelvo yo o alguien más?',
        ],
      },
      {
        numero: 2,
        fase: 'detectar',
        titulo: 'Investiga antes de prometer',
        icono: 'lupa',
        queHicimos:
          'Encontramos un proveedor externo que vigila el portal oficial y agenda citas. Leímos sus preguntas frecuentes, su política de reembolso y sus reseñas, y revisamos las reglas oficiales del portal.',
        porQueImporta: 'Si no entiendes bien cómo funciona, no lo puedes explicar ni defender.',
        checklist: ['Lee la letra pequeña', 'Busca reseñas reales', 'Revisa las reglas oficiales', 'Anota los riesgos'],
        ojo: 'No todo lo que dice «100 % reembolso» lo es: ese asterisco siempre esconde condiciones.',
      },
      {
        numero: 3,
        fase: 'disenar',
        titulo: 'Decide cómo lo vas a ofrecer',
        icono: 'mapa',
        queHicimos:
          'Decidimos ofrecerlo con nuestra marca y nuestro acompañamiento en español, sin manejar nunca las contraseñas de los clientes.',
        checklist: [
          '¿Qué haces tú y qué hace el proveedor?',
          '¿Qué datos tocas y cuáles no?',
          '¿Cómo explicas los riesgos?',
        ],
        ojo: 'Nunca pidas contraseñas por WhatsApp ni por tu web.',
      },
      {
        numero: 4,
        fase: 'disenar',
        titulo: 'Ponle un precio que siempre te deje ganancia',
        icono: 'precio',
        queHicimos:
          'Armamos el precio así: costo del proveedor + cambio de moneda + comisión del pago + una ganancia mínima fija por cliente. Si el proveedor no da descuento por persona, nosotros tampoco.',
        porQueImporta: 'Si cobras «a ojo», con el cambio de moneda o un reembolso terminas perdiendo plata.',
        checklist: [
          'Usa un cambio de moneda conservador',
          'Suma las comisiones',
          'Define tu ganancia mínima',
          'Guarda los precios en una tabla que puedas cambiar sin programar',
        ],
      },
      {
        numero: 5,
        fase: 'disenar',
        titulo: 'Escribe términos y condiciones claros',
        icono: 'documento',
        queHicimos:
          'Escribimos términos cortos y en lenguaje simple: qué es y qué no es el servicio, requisitos, riesgos, reembolsos y cómo usamos los datos.',
        checklist: [
          'Qué incluye',
          'Qué NO incluye',
          'Requisitos',
          'Reembolsos explicados en una tabla',
          'El cliente marca que acepta antes de pagar',
        ],
      },
      {
        numero: 6,
        fase: 'construir',
        titulo: 'Primero la base de datos, después la página',
        icono: 'base',
        queHicimos:
          'Creamos una tabla de precios y otra de solicitudes antes de escribir una sola línea de la página.',
        porQueImporta: 'Si los datos están bien pensados, la página sale casi sola.',
      },
      {
        numero: 7,
        fase: 'construir',
        titulo: 'Construye la página con IA',
        icono: 'codigo',
        queHicimos:
          'Con un asistente de código armamos el flujo completo: formulario con precio en vivo, términos, pago seguro, página de gracias, aviso por correo y un panel para administrar las solicitudes.',
        checklist: [
          'El precio se calcula en el servidor, nunca en el navegador',
          'El pago se confirma con el aviso de la pasarela',
          'Revisa en el celular',
          'Confirma que el código quedó subido antes de publicar',
        ],
      },
      {
        numero: 8,
        fase: 'construir',
        titulo: 'Prueba como si fueras el cliente',
        icono: 'prueba',
        queHicimos: 'Abrimos la página en vivo y revisamos que el precio fuera el correcto y que todo cargara bien.',
      },
      {
        numero: 9,
        fase: 'comunicar',
        titulo: 'Cuéntalo como lo contarías en persona',
        icono: 'mensaje',
        queHicimos:
          'Escribimos un mensaje corto para el canal de WhatsApp y otro personal, en tono cercano, sin prometer citas: lo que se garantiza es la devolución.',
        ojo: '«Te conseguimos cita en 3 meses» es una promesa; «Si no la conseguimos en 3 meses, te devolvemos el 100 %» es una garantía. Usa la segunda.',
      },
      {
        numero: 10,
        fase: 'comunicar',
        titulo: 'Diseña piezas que se entiendan en 2 segundos',
        icono: 'imagen',
        queHicimos:
          'Hicimos una imagen para el feed (1080x1350) y otra para historias (1080x1920), con una pregunta que pega: «¿Tu cita quedó en 1 o 2 años?»',
        checklist: [
          'Una sola idea por imagen',
          'La pregunta en grande',
          'El precio y el link abajo',
          'En historias, deja libres los bordes de arriba y de abajo',
        ],
      },
      {
        numero: 11,
        fase: 'lanzar',
        titulo: 'Monta la campaña en Meta',
        icono: 'campana',
        queHicimos:
          'Montamos una campaña de mensajes a WhatsApp, con público en español en Australia, presupuesto diario fijo durante 7 días y un mensaje predefinido para saber quién llega por el anuncio.',
        checklist: [
          'Usa la cuenta publicitaria del negocio, no la personal',
          'Revisa que la tarjeta esté vigente',
          'El perfil de Instagram tiene que ser el de la marca',
          'Cambia la plantilla de mensaje que trae Meta por defecto',
          'Revisa la vista previa antes de publicar',
        ],
      },
      {
        numero: 12,
        fase: 'lanzar',
        titulo: 'Mide y decide',
        icono: 'grafica',
        queHicimos: 'Dejamos el pixel listo para registrar las ventas y una fecha para revisar resultados.',
        checklist: [
          'Costo por conversación',
          'Cuántas conversaciones terminan en pago',
          'A los 3 días: seguir, cambiar o apagar',
        ],
      },
    ],
    errores: [
      'Publicar desde la cuenta publicitaria personal en vez de la del negocio.',
      'Lanzar con la tarjeta vencida: el anuncio se aprueba pero no sale.',
      'Que el anuncio saliera con el Instagram personal.',
      'Dejar la plantilla de WhatsApp que Meta pone por defecto: era un formulario que no tenía nada que ver.',
      'Prometer resultados en vez de garantizar la devolución.',
    ],
  },
]

export function getGuia(slug: string): Guia | undefined {
  return guias.find((g) => g.slug === slug)
}
